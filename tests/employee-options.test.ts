import {it,expect,afterEach} from 'vitest';
import {mkdtempSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Store} from '../src/main/store';
import {optionFields} from '../src/shared/employee-options';
import {captureBusiness,installBusiness} from '../src/main/business-snapshot';
import {applyCloudCommand} from '../src/main/cloud-commands';
const dirs:string[]=[],stores:Store[]=[];
function setup(){const dir=mkdtempSync(path.join(os.tmpdir(),'options-'));dirs.push(dir);const s=new Store(path.join(dir,'test.sqlite'));stores.push(s);return s;}
const base={code:'A',name:'موظف اختبار',paymentMethod:'نقدي',basic:'6000',active:true,startDate:'2026-01-01',costCenter:'زهره',job:'مشرف',department:'التشغيل'};
afterEach(()=>{for(const s of stores.splice(0))s.close();for(const d of dirs.splice(0))rmSync(d,{recursive:true,force:true});});
for(const field of optionFields)it(`preserves existing data and safely manages ${field}`,()=>{
 const s=setup(),a=s.saveEmployee({...base,[field]:'زهره'}),b=s.saveEmployee({...base,code:'B',[field]:'زهرة'});
 const original=s.employees();expect(s.employeeOptions()[field]).toEqual(expect.arrayContaining(['زهره','زهرة']));expect(s.employees()).toEqual(original);
 s.setSettings({company:'اختبار',roundingAccepted:true,penaltiesEnabled:false});
 let p=s.createPeriod('2026-09');for(const e of p.entries)s.saveEntry({periodId:p.id,id:e.id,version:e.version,inputs:e.inputs,checked:true});p=s.approve(p.id);
 const before=s.period(p.id);const draft=s.createPeriod('2026-10');
 expect(s.manageEmployeeOption({field,action:'rename',name:'زهره',newName:'زهرة'})).toEqual({mergeRequired:true});expect(s.employees()).toEqual(original);
 s.manageEmployeeOption({field,action:'rename',name:'زهره',newName:'زهرة',merge:true});
 expect(s.employees().map(e=>e[field])).toEqual(['زهرة','زهرة']);expect(s.employeeOptions()[field]).toEqual(['زهرة']);
 const after=s.period(p.id);expect(after.status).toBe('approved');for(let i=0;i<after.entries.length;i++){expect(after.entries[i].snapshot[field]).toBe('زهرة');expect(after.entries[i].result).toEqual(before.entries[i].result);expect(after.entries[i].inputs).toEqual(before.entries[i].inputs);}
 expect(s.period(draft.id).entries.every(e=>e.snapshot[field]==='زهرة')).toBe(true);
 expect(()=>s.saveEmployee(a)).toThrow();
 s.manageEmployeeOption({field,action:'delete',name:'زهرة'});expect(s.employees()).toHaveLength(2);expect(s.employees().every(e=>e[field]==='')).toBe(true);expect(s.employeeOptions()[field]).toEqual([]);
 expect(s.employees().map(e=>e.id)).toEqual([a.id,b.id]);
});
it('keeps unused options through settings changes, backup transport and reopen',()=>{
 const s=setup();s.manageEmployeeOption({field:'job',action:'add',name:'  مهندس  '});
 s.setSettings({company:'اختبار',roundingAccepted:true,penaltiesEnabled:false});
 const other=setup();installBusiness(other,captureBusiness(s));expect(other.employeeOptions().job).toEqual(['مهندس']);
 const reopened=new Store(s.filename);stores.push(reopened);expect(reopened.employeeOptions().job).toEqual(['مهندس']);
 expect(()=>s.manageEmployeeOption({field:'job',action:'add',name:'مهندس'})).toThrow();
 expect(()=>s.manageEmployeeOption({field:'basic',action:'delete',name:'6000'})).toThrow();
});
it('rejects operator management in the shared dispatcher',()=>{
 const s=setup();expect(()=>applyCloudCommand(s,{id:'op',actor:'u',method:'admin.employeeOptions',payload:{field:'job',action:'add',name:'مدير'},baseRevision:0,createdAt:''},{id:'u',active:true,role:'operator'} as any)).toThrow();expect(s.employeeOptions().job).toEqual([]);
});
