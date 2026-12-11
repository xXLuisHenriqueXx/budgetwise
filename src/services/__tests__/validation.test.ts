import { AppError, NotFoundError, ValidationError } from "@/services/errors";
import {
  validateCreateFixedExpenseInput,
  validateCreateVariableExpenseInput,
  validateUpdateExpenseInput,
  validateUpdateFixedExpenseInput,
  validateYearMonth,
} from "@/services/validation";

describe("service errors and validation", () => {
  it("constructs AppError, ValidationError, and NotFoundError with proper inheritance", () => {
    const appError = new AppError("Falha genérica", "GENERIC");
    const validationError = new ValidationError({ title: "Obrigatório" });
    const notFoundError = new NotFoundError("Registro não encontrado");

    expect(appError).toBeInstanceOf(Error);
    expect(appError.code).toBe("GENERIC");

    expect(validationError).toBeInstanceOf(AppError);
    expect(validationError.code).toBe("VALIDATION_ERROR");
    expect(validationError.fieldErrors).toEqual({ title: "Obrigatório" });

    expect(notFoundError).toBeInstanceOf(AppError);
    expect(notFoundError.code).toBe("NOT_FOUND");
  });

  describe("validateCreateVariableExpenseInput", () => {
    it("passes for valid variable expense inputs", () => {
      expect(() =>
        validateCreateVariableExpenseInput({
          title: "Supermercado semanal",
          amountCents: 18590,
          categoryId: "cat_supermercado",
          expenseDate: "2026-08-15",
        }),
      ).not.toThrow();
    });

    it("rejects blank title, zero/negative/float cents, missing categoryId, and invalid calendar date", () => {
      try {
        validateCreateVariableExpenseInput({
          title: "   ",
          amountCents: 0,
          categoryId: "",
          expenseDate: "2026-02-30",
        });
        throw new Error("Expected ValidationError to be thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        const validation = error as ValidationError;
        expect(validation.fieldErrors.title).toBeDefined();
        expect(validation.fieldErrors.amountCents).toBeDefined();
        expect(validation.fieldErrors.categoryId).toBeDefined();
        expect(validation.fieldErrors.expenseDate).toBeDefined();
      }
    });

    it("rejects negative and non-integer amountCents", () => {
      expect(() =>
        validateCreateVariableExpenseInput({
          title: "Café",
          amountCents: -500,
          categoryId: "cat_alimentacao",
          expenseDate: "2026-08-15",
        }),
      ).toThrow(ValidationError);

      expect(() =>
        validateCreateVariableExpenseInput({
          title: "Café",
          amountCents: 19.99,
          categoryId: "cat_alimentacao",
          expenseDate: "2026-08-15",
        }),
      ).toThrow(ValidationError);
    });
  });

  describe("validateUpdateExpenseInput", () => {
    it("rejects empty update payload and invalid provided fields", () => {
      expect(() => validateUpdateExpenseInput({})).toThrow(ValidationError);

      expect(() =>
        validateUpdateExpenseInput({
          title: "   ",
          amountCents: 10.5,
          expenseDate: "2026-04-31",
        }),
      ).toThrow(ValidationError);
    });

    it("accepts partial valid update payloads", () => {
      expect(() =>
        validateUpdateExpenseInput({ amountCents: 4500 }),
      ).not.toThrow();
    });
  });

  describe("validateCreateFixedExpenseInput and validateUpdateFixedExpenseInput", () => {
    it("validates required fixed expense fields", () => {
      expect(() =>
        validateCreateFixedExpenseInput({
          serviceId: "srv_netflix",
          planId: "pln_netflix_premium",
          amountCents: 5990,
          startDate: "2026-08-01",
        }),
      ).not.toThrow();

      expect(() =>
        validateCreateFixedExpenseInput({
          serviceId: "",
          amountCents: 0,
          startDate: "2026-02-29",
        }),
      ).toThrow(ValidationError);
    });

    it("rejects blank customTitle or invalid endDate on fixed expense update", () => {
      expect(() =>
        validateUpdateFixedExpenseInput({
          customTitle: "   ",
          amountCents: -10,
          endDate: "2026-13-01",
        }),
      ).toThrow(ValidationError);
    });
  });

  describe("validateYearMonth", () => {
    it("accepts valid YYYY-MM and rejects malformed or out-of-range months", () => {
      expect(() => validateYearMonth("2026-08")).not.toThrow();
      expect(() => validateYearMonth("2026-13")).toThrow(ValidationError);
      expect(() => validateYearMonth("2026-00")).toThrow(ValidationError);
      expect(() => validateYearMonth("2026-8")).toThrow(ValidationError);
    });
  });
});
