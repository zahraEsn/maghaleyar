export class AppError extends Error {
  constructor(code, errors) {
    super()
    this.code = code
    this.errors = [errors].flat()
  }
}
export const fail = (code, message) => {
  throw new AppError(code, message)
}
