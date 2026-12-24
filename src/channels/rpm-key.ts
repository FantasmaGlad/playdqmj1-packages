export const removeRpmKey = (fingerprint: string): string =>
  `sudo rpm -e $(rpm -qa 'gpg-pubkey*' | grep -i ${fingerprint.slice(-8).toLowerCase()})`;
