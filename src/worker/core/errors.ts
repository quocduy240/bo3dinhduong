/** Lỗi nghiệp vụ có mã rõ ràng; tầng HTTP tự chuyển thành mã trạng thái. */
export class AppError extends Error {
  constructor(
    public readonly code: "NOT_FOUND" | "VALIDATION" | "UNAUTHORIZED" | "RATE_LIMITED" | "UPSTREAM" | "CONFLICT",
    message: string,
  ) {
    super(message);
  }
}

export const httpStatus: Record<AppError["code"], 400 | 401 | 404 | 409 | 429 | 502> = {
  NOT_FOUND: 404,
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  RATE_LIMITED: 429,
  UPSTREAM: 502,
  CONFLICT: 409,
};
