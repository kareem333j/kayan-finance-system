export const optionFields = ['costCenter', 'job', 'department'] as const;
export type OptionField = typeof optionFields[number];
export type EmployeeOptions = Record<OptionField, string[]>;
export const optionLabels: Record<OptionField, string> = {costCenter:'مركز التكلفة / المشروع',job:'الوظيفة',department:'الإدارة / القسم'};
