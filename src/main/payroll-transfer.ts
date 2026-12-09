import { createHash } from 'node:crypto';
import { z } from 'zod';
import { numeric, type Inputs } from '../domain/payroll';
import { validDate } from '../domain/dates';
import { transferGroups, type TransferPreview } from '../shared/payroll-transfer';
import type { Store } from './store';

const schema=z.object({mode:z.enum(['salaries','month']),periodId:z.string(),sourceId:z.string().optional(),entryIds:z.array(z.string()).min(1).max(1000),fields:z.array(z.string()),effectiveDate:z.string().optional()});

function plan(store:Store,value:unknown){
  const request=schema.parse(value),target=store.period(request.periodId);
  if(new Set(request.entryIds).size!==request.entryIds.length)throw Error('تكرار في الموظفين المختارين');
  const source=request.mode==='month'?store.period(request.sourceId):target;
  if(request.mode==='month'&&(target.status!=='draft'||source.id===target.id))throw Error('اختر شهر مصدر مختلفًا وكشف وجهة غير معتمد');
  if(request.mode==='month'&&(!request.effectiveDate||!validDate(request.effectiveDate)||!request.effectiveDate.startsWith(target.month)))throw Error('اختر تاريخ سريان داخل شهر الوجهة');
  const custom=store.settings().formulas.customFields.filter(f=>f.mode==='manual');
  const groups=[...transferGroups,...custom.map(f=>({id:`custom:${f.id}`,label:f.name,keys:[] as (keyof Inputs)[]}))];
  if(request.mode==='month'&&(!request.fields.length||request.fields.some(id=>!groups.some(g=>g.id===id))))throw Error('اختر حقولًا صالحة للنسخ');
  const employees=new Map(store.employees().map(e=>[e.id,e]));
  const changes:TransferPreview['changes']=[],skipped:TransferPreview['skipped']=[];
  const batch:{periodId:string;id:string;version:number;inputs:Inputs;checked:boolean;effectiveDate?:string}[]=[];
  const salaries:{id:string;basic:string;version:number}[]=[];
  for(const id of request.entryIds){
    const row=target.entries.find(e=>e.id===id);if(!row)throw Error('أحد الموظفين خارج الكشف؛ أعد فتح النافذة');
    const employee=employees.get(row.employeeId),from=source.entries.find(e=>e.employeeId===row.employeeId);
    if(!employee||!from){skipped.push({name:row.snapshot.name,reason:!employee?'الموظف محذوف':'غير موجود في شهر المصدر'});continue;}
    if(request.mode==='salaries'){
      if(!row.inputs.basic.trim()){skipped.push({name:row.snapshot.name,reason:'الراتب غير مسجل'});continue;}
      const basic=numeric(row.inputs.basic,'الراتب الأساسي');
      if(employee.basic!==''&&numeric(employee.basic)===basic)continue;
      changes.push({entryId:id,employeeId:employee.id,name:employee.name,fieldId:'basic',field:'الراتب الأساسي',before:employee.basic,after:basic});
      salaries.push({id:employee.id,basic,version:employee.version});continue;
    }
    const effective=store.inputsAt(row.id,request.effectiveDate!,row.inputs);
    const inputs:Inputs={...effective,customValues:{...effective.customValues}};
    for(const group of groups.filter(g=>request.fields.includes(g.id))){
      const customId=group.id.startsWith('custom:')?group.id.slice(7):null;
      const before=customId?row.inputs.customValues?.[customId]??'0':group.keys.map(k=>row.inputs[k]).join(' / ');
      const after=customId?from.inputs.customValues?.[customId]??'0':group.keys.map(k=>from.inputs[k]).join(' / ');
      if(before===after)continue;
      if(customId)inputs.customValues![customId]=after;
      else for(const key of group.keys)(inputs as any)[key]=from.inputs[key];
      changes.push({entryId:id,employeeId:employee.id,name:row.snapshot.name,fieldId:group.id,field:group.label,before,after});
    }
    if(changes.some(c=>c.entryId===id))batch.push({periodId:target.id,id,version:row.version,inputs,checked:false,effectiveDate:request.effectiveDate});
  }
  // Fingerprint includes histories: an unchanged month-end value can hide a changed effective-date value.
  const histories=store.db.prepare('SELECT entry_id,effective_date,patch FROM input_history WHERE entry_id IN (SELECT id FROM entries WHERE period_id=?) ORDER BY id').all(target.id);
  const token=createHash('sha256').update(JSON.stringify({request,target,source,employees:[...employees.values()],settings:store.settings(),histories})).digest('hex');
  return {preview:{request,token,changes,skipped,count:new Set(changes.map(c=>c.employeeId)).size} satisfies TransferPreview,batch,salaries};
}

export function previewTransfer(store:Store,value:unknown){return plan(store,value).preview;}
export function applyTransfer(store:Store,value:unknown){
  const v=z.object({request:schema,token:z.string().length(64)}).parse(value);
  return store.db.transaction(()=>{
    const {preview,batch,salaries}=plan(store,v.request);
    if(preview.token!==v.token)throw Error('تغيرت البيانات بعد المعاينة؛ اعرض المعاينة مجددًا قبل التأكيد');
    for(const item of salaries){
      const employee=store.employees().find(e=>e.id===item.id)!;
      // Intentionally only change the master basic and its concurrency version. No historical snapshots or inputs.
      store.db.prepare('UPDATE employees SET data=?,version=? WHERE id=?').run(JSON.stringify({...employee,basic:item.basic,version:item.version+1}),item.version+1,item.id);
    }
    if(batch.length){
      const result=store.saveEntries(batch);
      for(const item of batch){const actual=result.entries.find(e=>e.id===item.id)!;
        for(const change of preview.changes.filter(c=>c.entryId===item.id)){
          const group=transferGroups.find(g=>g.id===change.fieldId);
          const custom=store.settings().formulas.customFields.find(f=>f.mode==='manual'&&`custom:${f.id}`===change.fieldId);
          const after=group?group.keys.map(k=>actual.inputs[k]).join(' / '):actual.inputs.customValues?.[custom!.id]??'0';
          if(after!==change.after)throw Error('توجد تعديلات لاحقة لتاريخ السريان؛ اختر آخر يوم في الشهر ثم أعد المعاينة');
        }
      }
    }
    if(preview.count)store.audit(v.request.mode==='salaries'?'تثبيت الرواتب في ملفات الموظفين':'نسخ مدخلات بين شهرين',{...preview,token:undefined});
    return {count:preview.count,skipped:preview.skipped.length};
  })();
}
