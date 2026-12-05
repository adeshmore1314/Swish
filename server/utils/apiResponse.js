// One response shape everywhere: { success, data, message }.
export const sendSuccess = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, data, message });

// Errors thrown with ApiError are safe to show to the client.
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.isOperational = true;
  }
}
