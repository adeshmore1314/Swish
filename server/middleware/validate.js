import { validationResult } from 'express-validator';

// Turns express-validator results into one consistent 400 response.
export default function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({ success: false, data: null, message: errors[0].message, errors });
}
