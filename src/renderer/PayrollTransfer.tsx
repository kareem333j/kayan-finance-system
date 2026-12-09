import React,{useState,useRef} from 'react';
import type { Period,State } from '../shared/types';
import { monthEnd } from '../domain/dates';
import { transferGroups,type TransferPreview } from '../shared/payroll-transfer';

export default function PayrollTransfer({mode,period,state,ids,close,done}:{mode:'salaries'|'month';period:Period;state:State;ids:string[];close:()=>void;done:(count:number)=>Promise<void>}){
  const sources=state.periods.filter(p=>p.id!==period.id);
  const [sourceId,setSource]=useState(sources.find(p=>p.month<period.month)?.id||sources[0]?.id||'');
  const [fields,setFields]=useState<string[]>(['basic']);
  const [date,setDate]=useState(`${period.month}-01`);
  const [preview,setPreview]=useState<TransferPreview|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const running=useRef(false);
  const groups=[...transferGroups,...state.settings.formulas.customFields.filter(f=>f.mode==='manual').map(f=>({id:`custom:${f.id}`,label:f.name,keys:[]}))];
  const execute=async(apply:boolean)=>{if(running.current)return;running.current=true;setBusy(true);setError('');try{
    if(apply&&preview){const result=await window.payroll.call('payroll.transfer.apply',{request:preview.request,token:preview.token});await done(result.count);}
    else setPreview(await window.payroll.call('payroll.transfer.preview',{mode,periodId:period.id,sourceId,entryIds:ids,fields,effectiveDate:date}));
  }catch(e:any){setError(e.message);setPreview(null);}finally{running.current=false;setBusy(false);}};
  const title=mode==='salaries'?'حفظ الرواتب في بيانات الموظفين':'سحب بيانات من شهر آخر';
  return <div className="overlay"><section className="modal wide" role="dialog" aria-modal="true" aria-label={title}>
    <div className="modal-head"><h2>{title}</h2><button disabled={busy} onClick={close} aria-label="إغلاق">×</button></div>
    <div className="transfer-content">
      <p>الشهر الحالي: <strong>{period.month}</strong> · النطاق: <strong>{ids.length} موظف</strong> (المحددون، أو نتائج البحث الحالية عند عدم التحديد).</p>
      {mode==='salaries'?<p>تحديث حقل الراتب الأساسي فقط في ملفات الموظفين ليُستخدم عند إنشاء الشهور القادمة. كشوف الشهور الموجودة لن تتغير. الراتب صفر يُنسخ أيضًا، والراتب الفارغ يُستبعد.</p>:<>
        <p>نسخ المدخلات الشهرية المحفوظة فقط، بما فيها الأصفار، واستبدال الحقول المختارة للموظفين المشتركين حسب هويتهم. المتابعة اليومية وبيانات الموظف وحالة الصرف لا تُنسخ. الحسابات تستخدم قواعد شهر الوجهة وتحتاج الصفوف المتغيرة إلى مراجعة.</p>
        <label>شهر المصدر<select disabled={busy} value={sourceId} onChange={e=>{setSource(e.target.value);setPreview(null);}}>{sources.map(p=><option key={p.id} value={p.id}>{p.month} — {p.status==='approved'?'معتمد':'مسودة'}</option>)}</select></label>
        <label>تاريخ سريان القيم في الشهر الحالي<input type="date" min={`${period.month}-01`} max={monthEnd(period.month)} disabled={busy} value={date} onChange={e=>{setDate(e.target.value);setPreview(null);}}/></label>
        <p>تاريخ بدء الاستحقاق لا يُنسخ لأنه مرتبط بشهره. عند وجود تعديلات لاحقة لتاريخ السريان قد يلزم اختيار آخر يوم في الشهر للحفاظ على سجل التعديلات.</p>
        <fieldset disabled={busy}><legend>الحقول المطلوب نسخها</legend><div className="transfer-fields">{groups.map(g=><label key={g.id}><input type="checkbox" checked={fields.includes(g.id)} onChange={e=>{setFields(e.target.checked?[...fields,g.id]:fields.filter(f=>f!==g.id));setPreview(null);}}/>{g.label}</label>)}</div></fieldset>
      </>}
      {error&&<p role="alert" className="error">{error}</p>}
      {preview&&<><h3>المعاينة: {preview.count} موظف سيتغير · {preview.skipped.length} مستبعد</h3>
        <div className="transfer-table"><table><thead><tr><th>الموظف</th><th>الحقل</th><th>قبل</th><th>بعد</th></tr></thead><tbody>{preview.changes.map((c,i)=><tr key={i}><td>{c.name}</td><td>{c.field}</td><td>{c.before||'غير مسجل'}</td><td>{c.after||'فارغ'}</td></tr>)}</tbody></table></div>
        {preview.skipped.map((s,i)=><p key={i}>{s.name}: {s.reason}</p>)}
        {!preview.count&&<p>لا توجد قيم مختلفة لتطبيقها.</p>}
      </>}
    </div>
    <div className="modal-foot"><button className="secondary" disabled={busy} onClick={close}>إلغاء</button><button className="secondary" disabled={busy||!ids.length||(mode==='month'&&(!sourceId||!fields.length))} onClick={()=>execute(false)}>معاينة التغييرات</button><button className="primary" disabled={busy||!preview?.count} onClick={()=>execute(true)}>{busy?'جارٍ التنفيذ…':'تأكيد تطبيق التغييرات'}</button></div>
  </section></div>;
}
