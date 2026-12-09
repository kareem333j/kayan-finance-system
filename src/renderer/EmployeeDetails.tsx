export {EmployeeHistory} from './EmployeeHistory';
import {EmployeeOptionSelect} from './EmployeeOptions';
import type {EmployeeOptions} from '../shared/employee-options';
import {useState,useEffect} from 'react';
import {dailyLabels} from '../shared/types';
import type {Employee} from '../shared/types';
import {money} from '../domain/payroll';
export function EmployeeExtraFields({value,onChange,options}:{options?:EmployeeOptions;value:Partial<Employee>;onChange:(e:Partial<Employee>)=>void}){
 const field=(key:keyof Employee,label:string,type='text',required=false)=><label className="field" key={key}><span>{label}</span><input type={type} required={required} value={String(value[key]??'')} onChange={e=>onChange({...value,[key]:e.target.value})}/></label>;
 return <><h3 className="section-title">بيانات الدفع</h3><div className="form-grid three-cols">{value.paymentMethod==='بنكي'&&<>{field('bankName','اسم البنك')}{field('accountNumber','رقم الحساب البنكي','text',true)}{field('accountHolder','اسم صاحب الحساب')}</>}{value.paymentMethod==='فودافون كاش'&&field('walletNumber','رقم محفظة فودافون كاش','tel',true)}{value.paymentMethod==='إنستا باي'&&field('instapayAddress','عنوان الدفع على إنستا باي','text',true)}</div><h3 className="section-title">البيانات الشخصية والتواصل</h3><div className="form-grid three-cols">{field('birthDate','تاريخ الميلاد','date')}{field('gender','النوع')}{field('maritalStatus','الحالة الاجتماعية')}{field('nationality','الجنسية')}{field('email','البريد الإلكتروني','email')}{field('emergencyName','اسم جهة اتصال الطوارئ')}{field('emergencyPhone','هاتف الطوارئ','tel')}</div><h3 className="section-title">الملف الوظيفي</h3><div className="form-grid three-cols"><EmployeeOptionSelect field="department" value={value.department||''} options={options} onChange={department=>onChange({...value,department})}/>{field('contractType','نوع التعاقد')}{field('contractEnd','تاريخ انتهاء العقد','date')}{field('qualification','المؤهل الدراسي')}{field('insuranceNumber','الرقم التأميني')}</div><small className="muted">الحقول الإضافية اختيارية، وبيانات الدفع المطلوبة تظهر بحسب الطريقة المختارة. الملاحظات القديمة محفوظة.</small></>;
}
