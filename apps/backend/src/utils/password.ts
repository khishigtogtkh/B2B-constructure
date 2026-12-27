export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

/** Long enough, but the first ones anybody would try. */
const COMMON_PASSWORDS = new Set([
  "password",
  "password1",
  "password12",
  "password123",
  "passw0rd",
  "p@ssw0rd",
  "qwertyui",
  "qwerty12",
  "qwerty123",
  "qwertyuiop",
  "asdfghjk",
  "asdfghjkl",
  "1q2w3e4r",
  "1q2w3e4r5t",
  "1qaz2wsx",
  "q1w2e3r4",
  "abcd1234",
  "abc12345",
  "abcdefgh",
  "a1234567",
  "a12345678",
  "aa123456",
  "aa12345678",
  "iloveyou",
  "sunshine",
  "princess",
  "football",
  "baseball",
  "superman",
  "welcome1",
  "admin123",
  "administrator",
  "mongolia",
  "mongol123",
  "ulaanbaatar",
  "12341234",
  "11112222",
  "11223344",
  "12344321",
  "123123123",
  "123456789a",
  "12345678a",
  "нууцүг12",
]);

const DIGITS = "01234567890123456789";
const DIGITS_BACKWARDS = [...DIGITS].reverse().join("");

const isEasyToGuess = (password: string) => {
  const value = password.toLowerCase();

  return (
    COMMON_PASSWORDS.has(value) ||
    /^(.)\1+$/.test(value) ||
    DIGITS.includes(value) ||
    DIGITS_BACKWARDS.includes(value)
  );
};

/** What is wrong with a new password, or null when it can be used. */
export const passwordProblem = (password: unknown, email?: string) => {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Нууц үгээ ${MIN_PASSWORD_LENGTH}-аас дээш тэмдэгтээр бичнэ үү`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Нууц үг ${MAX_PASSWORD_LENGTH} тэмдэгтээс хэтрэхгүй байх ёстой`;
  }

  const address = email?.trim().toLowerCase();
  const value = password.trim().toLowerCase();
  if (address && (value === address || value === address.split("@")[0])) {
    return "Имэйлээсээ өөр нууц үг бичнэ үү";
  }
  if (isEasyToGuess(password)) {
    return "Энэ нууц үгийг таахад амархан. Өөр нууц үг бичнэ үү";
  }
  return null;
};
