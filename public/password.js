// Passwords people pick most often, refused for new passwords. The server
// never sees the password, so this check can only happen here.
const COMMON = new Set(('password password1 password123 passw0rd 1234567890 12345678910 123456789a qwertyuiop ' +
  'qwerty1234 qwerty123456 iloveyou123 1q2w3e4r5t 1qaz2wsx3edc abcdefghij abc1234567 letmein123 welcome123 ' +
  'sharesecure sharesecure1 administrator changeme123 football123 baseball123 superman123 sunshine123 ' +
  'princess123 dragon1234 monkey1234 trustno1234 zaq12wsxcde 0987654321 1111111111 0000000000 aaaaaaaaaa').split(' '));

// → why this password can't be used, or null
export function weakPassword(pass, user) {
  const lower = pass.toLowerCase();
  if (COMMON.has(lower)) return 'That password is one of the most common ones. Pick another.';
  if (user && lower.includes(user.toLowerCase())) return 'Don’t put your username in your password.';
  if (/^(.)\1+$/.test(pass)) return 'Use more than one character over and over.';
  return null;
}
