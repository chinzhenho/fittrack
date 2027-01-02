import type { BmiCategory } from '@fittrack/engine';
import { tr } from './i18n';

/** Malaysia CPG Management of Obesity (2023) Asian cut-offs, in neutral wording. */
export const BMI_TEXT: Record<BmiCategory, string> = tr({
  underweight: 'Underweight',
  normal: 'Healthy',
  overweight: 'Overweight',
  obese: 'Obese',
});
