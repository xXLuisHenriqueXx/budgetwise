import { useCallback, useState } from "react";

import type {
  CreateFixedExpenseInput,
  CreateVariableExpenseInput,
  YearMonth,
} from "@/domain/types";
import { ValidationError } from "@/services/errors";
import { createVariableExpense } from "@/services/expenses";
import { createFixedExpense } from "@/services/fixed-expenses";

export interface UseCreateExpenseResult {
  isSubmitting: boolean;
  fieldErrors: Record<string, string>;
  submitError: string | null;
  clearFieldError: (field: string) => void;
  resetErrors: () => void;
  submitVariable: (input: CreateVariableExpenseInput) => Promise<boolean>;
  submitFixed: (
    input: CreateFixedExpenseInput,
    referenceYearMonth?: YearMonth,
  ) => Promise<boolean>;
}

export function useCreateExpense(): UseCreateExpenseResult {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const clearFieldError = useCallback((field: string) => {
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }, []);

  const resetErrors = useCallback(() => {
    setFieldErrors({});
    setSubmitError(null);
  }, []);

  const handleSubmissionError = useCallback((err: unknown) => {
    if (err instanceof ValidationError) {
      setFieldErrors(err.fieldErrors);
      setSubmitError(null);
      return;
    }

    setSubmitError(
      err instanceof Error
        ? err.message
        : "Não foi possível salvar o gasto. Tente novamente.",
    );
  }, []);

  const submitVariable = useCallback(
    async (input: CreateVariableExpenseInput): Promise<boolean> => {
      try {
        setIsSubmitting(true);
        setFieldErrors({});
        setSubmitError(null);
        await createVariableExpense(input);
        return true;
      } catch (err) {
        handleSubmissionError(err);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleSubmissionError],
  );

  const submitFixed = useCallback(
    async (
      input: CreateFixedExpenseInput,
      referenceYearMonth?: YearMonth,
    ): Promise<boolean> => {
      try {
        setIsSubmitting(true);
        setFieldErrors({});
        setSubmitError(null);
        await createFixedExpense(input, { referenceYearMonth });
        return true;
      } catch (err) {
        handleSubmissionError(err);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleSubmissionError],
  );

  return {
    isSubmitting,
    fieldErrors,
    submitError,
    clearFieldError,
    resetErrors,
    submitVariable,
    submitFixed,
  };
}
