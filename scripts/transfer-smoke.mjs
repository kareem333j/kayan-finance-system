import {_electron as electron} from 'playwright';
import {mkdtempSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
mkdirSync('test-results',{recursive:true});
const data=mkdtempSync(path.resolve('test-results/transfer-'));
const env={...process.env,KAYAN_TEST_DATA:data};delete env.ELECTRON_RUN_AS_NODE;
console.log('Launching isolated Electron test');
const app=await electron.launch({args:['.'],env,timeout:30000});
console.log('Electron launched');
app.process().on('exit',code=>console.log('Electron exit',code));
try{
 const page=await app.firstWindow({timeout:15000});page.setDefaultTimeout(15000);await page.waitForLoadState('domcontentloaded');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByLabel('كلمة المرور').fill('Transfer-Test-1234');
 await page.getByRole('button',{name:/حفظ وبدء العمل|إنشاء مساحة العمل/}).click();
 await page.getByRole('heading',{name:'أهلًا بك في مساحة الرواتب'}).waitFor();
 await page.evaluate(async()=>{
   const api=window.payroll;
   await api.call('employee.save',{code:'T1',name:'موظف تجريبي',basic:'6000',paymentMethod:'نقدي',active:true});
   const p=await api.call('period.create','2026-10'),e=p.entries[0];
   await api.call('entry.save',{periodId:p.id,id:e.id,version:e.version,inputs:{...e.inputs,basic:'7500',incentive:'400'},checked:true,effectiveDate:'2026-10-01'});
 });
 await page.getByRole('button',{name:'تحديث البيانات (Refresh)'}).click();
 await page.getByRole('button',{name:/٢٠٢٦|2026/}).first().click();
 await page.getByRole('button',{name:'حفظ الرواتب في بيانات الموظفين',exact:true}).click();
 let dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'معاينة التغييرات'}).click();
 await dialog.getByRole('cell',{name:'7500',exact:true}).waitFor();
 await page.screenshot({path:'test-results/transfer-salaries.png'});
 await dialog.getByRole('button',{name:'تأكيد تطبيق التغييرات'}).click();await dialog.waitFor({state:'hidden'});
 assert.equal((await page.evaluate(()=>window.payroll.call('state'))).employees[0].basic,'7500');
 await page.getByRole('button',{name:'إنشاء كشف شهر'}).click();await page.getByLabel('شهر الرواتب').fill('2026-11');await page.getByRole('button',{name:'إنشاء الكشف',exact:true}).click();
 await page.getByRole('button',{name:'سحب بيانات من شهر آخر',exact:true}).click();dialog=page.getByRole('dialog');
 await dialog.getByLabel('الحافز',{exact:true}).check();await dialog.getByRole('button',{name:'معاينة التغييرات'}).click();
 await dialog.getByRole('cell',{name:'400',exact:true}).waitFor();await page.screenshot({path:'test-results/transfer-month.png'});
 await dialog.getByRole('button',{name:'تأكيد تطبيق التغييرات'}).click();await dialog.waitFor({state:'hidden'});
 const state=await page.evaluate(()=>window.payroll.call('state'));
 const p=await page.evaluate(id=>window.payroll.call('period.get',id),state.periods.find(p=>p.month==='2026-11').id);
 assert.equal(p.entries[0].inputs.basic,'7500');assert.equal(p.entries[0].inputs.incentive,'400');assert.equal(p.entries[0].checked,false);assert.deepEqual(errors,[]);
 console.log('Transfer UI smoke passed: preview, salary persistence, next month, selective copy.');
}catch(error){console.error(error);throw error;}finally{
 const child=app.process();
 const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill();},5000);
 try{await app.close();}finally{clearTimeout(timeout);}
}
