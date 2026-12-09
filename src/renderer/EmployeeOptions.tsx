import {useState} from 'react';
import {optionFields,optionLabels,type EmployeeOptions,type OptionField} from '../shared/employee-options';

export function EmployeeOptionSelect({field,value,options,onChange}:{field:OptionField;value:string;options?:EmployeeOptions;onChange:(value:string)=>void}){
 return <label className="field"><span>{optionLabels[field]}</span><select value={value} onChange={e=>onChange(e.target.value)}><option value="">غير محدد</option>{[...new Set([...(options?.[field]||[]),...(value?[value]:[])])].map(name=><option key={name} value={name}>{name}</option>)}</select></label>;
}

export function EmployeeOptionsManager({options,onChanged}:{options?:EmployeeOptions;onChanged:()=>Promise<void>}){
 const [field,setField]=useState<OptionField>('costCenter'),[selected,setSelected]=useState(''),[name,setName]=useState(''),[newName,setNewName]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[pending,setPending]=useState<'merge'|'delete'|null>(null);
 async function execute(action:'add'|'rename'|'delete',merge=false){
  setBusy(true);setError('');setMessage('');
  try{const result=await window.payroll.call('admin.employeeOptions',{field,action,name:action==='add'?newName:selected,newName:action==='rename'?name:undefined,merge});
   if(result.mergeRequired){setPending('merge');return;}
   await onChanged();setPending(null);setSelected('');setName('');setNewName('');setMessage(action==='add'?'تمت إضافة الاسم بنجاح':action==='delete'?'تم حذف الاسم دون حذف الموظفين':'تم تحديث الاسم بنجاح');
  }catch(e:any){setError(e.message);}finally{setBusy(false);}
 }
 return <details className="employee-options-manager">
  <summary><span className="options-heading-icon" aria-hidden="true">☷</span><span className="options-heading"><strong>إدارة مراكز التكلفة والوظائف والإدارات</strong><small>تنظيم الاختيارات المتاحة في ملف الموظف</small></span><span className="options-expand" aria-hidden="true">⌄</span></summary>
  <div className="options-body">
   <fieldset disabled={busy||!!pending}>
    <div className="options-tabs" role="group" aria-label="نوع القائمة">{optionFields.map(f=><button type="button" key={f} aria-pressed={field===f} className={field===f?'active':''} onClick={()=>{setField(f);setSelected('');setName('');setNewName('');setError('');setMessage('');}}>{f==='costCenter'?'مراكز التكلفة':f==='job'?'الوظائف':'الإدارات / الأقسام'}<span>{options?.[f].length||0}</span></button>)}</div>
    <div className="options-panels">
     <section className="options-panel"><h3>إضافة اسم جديد</h3><p>أضف اختيارًا ليظهر في ملفات الموظفين.</p><label className="field"><span>الاسم المراد إضافته</span><input value={newName} maxLength={1000} placeholder="اكتب الاسم هنا" onChange={e=>setNewName(e.target.value)}/></label><div className="options-actions"><button className="primary" type="button" disabled={!newName.trim()} onClick={()=>execute('add')}>＋ إضافة اسم</button></div></section>
     <section className="options-panel"><h3>تعديل اسم أو حذفه</h3><p>اختر الاسم المسجل لإدارة الموظفين المرتبطين به.</p><div className="options-edit-fields"><label className="field"><span>الاسم الحالي</span><select value={selected} onChange={e=>{setSelected(e.target.value);setName(e.target.value);setMessage('');}}><option value="">اختر من القائمة</option>{options?.[field].map(n=><option key={n}>{n}</option>)}</select></label><label className="field"><span>الاسم الجديد</span><input value={name} disabled={!selected} maxLength={1000} placeholder="اختر الاسم الحالي أولًا" onChange={e=>setName(e.target.value)}/></label></div><div className="options-actions"><button className="secondary" type="button" disabled={!selected||!name.trim()||name.trim()===selected} onClick={()=>execute('rename')}>تعديل الاسم</button><button className="secondary options-delete" type="button" disabled={!selected} onClick={()=>setPending('delete')}>حذف الاسم</button></div></section>
    </div>
   </fieldset>
   <p className="options-note">تعديل الاسم يحدّث الموظفين وتصنيفات التقارير دون تغيير مبالغ الرواتب. حذف الاسم يفرّغ الحقل فقط ويحافظ على الموظفين.</p>
   {pending&&<div className="options-confirm" role="alert"><strong>{pending==='merge'?'الاسم موجود بالفعل':'تأكيد حذف الاسم'}</strong><p>{pending==='merge'?'هل تريد دمج «'+selected+'» مع «'+name.trim()+'» وتحديث جميع الموظفين المرتبطين به؟':'سيتم إفراغ «'+selected+'» من الموظفين والتقارير. لن يتم حذف أي موظف.'}</p><div className="options-actions"><button className={pending==='merge'?'primary':'danger-btn'} type="button" disabled={busy} onClick={()=>execute(pending==='merge'?'rename':'delete',pending==='merge')}>{pending==='merge'?'دمج':'تأكيد الحذف'}</button><button className="secondary" type="button" disabled={busy} onClick={()=>setPending(null)}>إلغاء</button></div></div>}
   {error&&<p role="alert" className="alert">{error}</p>}{message&&<p role="status" className="options-success">{message}</p>}
  </div>
 </details>;
}
