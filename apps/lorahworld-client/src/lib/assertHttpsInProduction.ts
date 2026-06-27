
export default function assertHttpsInProduction(urlValue: string): urlValue is string {
  // Ensure https:// in production
  if (process.env.NODE_ENV === 'production' || process.env.SCHEMAVAULTS_APP_ENVIRONMENT === 'production') {
    if (urlValue.startsWith('https://')) {
      return true;
    } else {
      return false;
    }
  }

  // accept any other url outside production
  return true;
}
