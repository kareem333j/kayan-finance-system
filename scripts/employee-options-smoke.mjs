import {_electron as electron} from 'playwright';
import {mkdtempSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
mkdirSync('test-results',{recursive:true});
const env={...process.env,KAYAN_TEST_DATA:mkdtempSync(path.resolve('test-results/options-'))};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,timeout:30000});
const child=app.process();
try{
 const page=await app.firstWindow();page.setDefaultTimeout(15000);await page.waitForLoadState('domcontentloaded');
 await page.evaluate(async()=>{await window.payroll.call('auth.setup','Options-Test-1234');for(const [code,costCenter] of [['A','زهره'],['B','زهرة']])await window.payroll.call('employee.save',{code,name:`موظف ${code}`,costCenter,job:'مشرف',department:'التشغيل',basic:'6000',paymentMethod:'نقدي',active:true});});
 await page.reload();await page.getByRole('button',{name:'الموظفون',exact:true}).click();
 await page.getByText('إدارة مراكز التكلفة والوظائف والإدارات',{exact:true}).click();
 await page.getByLabel('الاسم الحالي',{exact:true}).selectOption('زهره');await page.getByLabel('الاسم الجديد',{exact:true}).fill('زهرة');await page.getByRole('button',{name:'تعديل الاسم',exact:true}).click();
 await page.getByRole('button',{name:'إلغاء',exact:true}).click();
 assert.equal((await page.evaluate(()=>window.payroll.call('state'))).employees.find(e=>e.code==='A').costCenter,'زهره');
 await page.getByRole('button',{name:'تعديل الاسم',exact:true}).click();await page.getByRole('button',{name:'دمج',exact:true}).click();
 await page.getByLabel('الاسم الحالي',{exact:true}).selectOption('زهرة');
 assert.ok((await page.evaluate(()=>window.payroll.call('state'))).employees.every(e=>e.costCenter==='زهرة'));
 await page.getByRole('button',{name:'حذف الاسم',exact:true}).click();await page.getByRole('button',{name:'تأكيد الحذف',exact:true}).click();
 await page.getByLabel('الاسم الحالي',{exact:true}).locator('option').filter({hasText:'زهرة'}).waitFor({state:'detached'});
 const state=await page.evaluate(()=>window.payroll.call('state'));assert.equal(state.employees.length,2);assert.ok(state.employees.every(e=>e.costCenter===''));
 await page.getByRole('button',{name:'إضافة موظف',exact:false}).first().click();
 for(const label of ['مركز التكلفة / المشروع','الوظيفة','الإدارة / القسم'])assert.equal(await page.getByLabel(label,{exact:true}).evaluate(el=>el.tagName),'SELECT');
 console.log('Employee options UI passed: merge cancellation, confirmed merge, deletion, three dropdowns.');
}catch(error){console.error(error);throw error;}finally{const timer=setTimeout(()=>{if(child.exitCode===null)child.kill();},5000);try{await app.close();}finally{clearTimeout(timer);}}
