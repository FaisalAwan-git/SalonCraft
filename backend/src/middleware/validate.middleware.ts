import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

/**
 * Zod validation middleware factory.
 * Validates request body/params/query against a Zod schema.
 * Returns 422 Unprocessable Entity on validation failure.
 *
 * Usage:
 *   router.post('/register', validate(registerSchema), authController.register);
 */
export function validate(schema: AnyZodObject) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({ body: req.body, query: req.query, params: req.params });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(422).json({
          success: false,
          message: 'Validation failed',
          errors: error.errors.map((e) => ({
            field: e.path.slice(1).join('.'), // Remove 'body' prefix
            message: e.message,
          })),
        });
        return;
      }
      next(error);
    }
  };
}
