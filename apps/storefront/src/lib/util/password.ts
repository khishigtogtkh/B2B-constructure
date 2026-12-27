export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_LENGTH = 128

/**
 * What is wrong with a new password, as far as the browser can tell. The
 * backend has the last word, it also refuses the ones that are easy to guess.
 */
export const newPasswordError = (password: string) => {
  if (!password) {
    return "Нууц үгээ бичнэ үү"
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Нууц үгээ ${MIN_PASSWORD_LENGTH}-аас дээш тэмдэгтээр бичнэ үү`
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Нууц үг ${MAX_PASSWORD_LENGTH} тэмдэгтээс хэтрэхгүй байх ёстой`
  }
  return undefined
}

export const emailError = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? undefined
    : email.trim()
    ? "Имэйлээ зөв бичнэ үү"
    : "Имэйлээ бичнэ үү"
