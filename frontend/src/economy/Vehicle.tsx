export default function Vehicle({ vehicle }: { vehicle?: string }) {
  if (vehicle === 'buggy') {
    return <>
      <ellipse rx="17" ry="12" fill="#101321" opacity=".8" />
      <path d="M-14 -10h7v5h-7zm0 15h7v5h-7zM8 -10h7v5H8zm0 15h7v5H8z" fill="#1d2330" stroke="#ad9ca0" />
      <path d="M-14 -5h11l6 2h12v6H3l-6 2h-11z" fill="#ff6464" stroke="#ffc29d" />
      <rect x="-7" y="-4" width="9" height="8" rx="2" fill="#20354b" stroke="#ffc29d" />
      <path d="M-14 -7v14m27 -9v4" stroke="#ffedc5" strokeWidth="1.5" />
    </>
  }

  if (vehicle === 'navette') {
    return <>
      <ellipse cx="-5" rx="15" ry="12" fill="#101321" opacity=".8" />
      <path d="M-4 -5l-8 -7v8l-3 4 3 4v8l8 -7L9 5l8 -5-8 -5z" fill="#9b81f4" stroke="#ead5ff" />
      <ellipse cx="5" rx="5" ry="2.8" fill="#23394d" stroke="#a2e9ff" />
      <path d="M-13 0h-6m7 -7h-5m5 14h-5" stroke="#6aedff" strokeWidth="2" strokeLinecap="round" />
    </>
  }

  const menthe = vehicle === 'tracteur-menthe'
  const comete = vehicle === 'tracteur-comete'
  return <>
    <ellipse rx="17" ry="12" fill="#101321" opacity=".8" />
    <path d="M-14 -8h7v4h-7zm0 12h7v4h-7zM8 -6h6v4H8zm0 8h6v4H8z" fill="#10111d" stroke="#9692a9" />
    <rect x="-12" y="-5" width="25" height="10" rx="3"
      fill={comete ? '#e15d78' : menthe ? '#57d5a5' : '#f3a347'} stroke={comete ? '#ffbfcf' : menthe ? '#b9ffe3' : '#ffe0a2'} />
    <rect x="-9" y="-4" width="8" height="8" rx="2" fill="#294968" />
    <path d="M-8 -2h4M10 -3v6" stroke="#fff4b1" strokeWidth="1.5" strokeLinecap="round" />
  </>
}
