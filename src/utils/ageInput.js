import { createStrictIntegerInputProps } from './formInputGuards.js'
import { MAX_PATIENT_AGE, MIN_PATIENT_AGE } from './validation.js'

/**
 * Shared input props and event guards for strict whole-number patient age inputs (1..120).
 */
export function createAgeInputProps(value, onValueChange) {
  return createStrictIntegerInputProps(value, onValueChange, {
    min: MIN_PATIENT_AGE,
    max: MAX_PATIENT_AGE,
    maxLength: 3,
  })
}
