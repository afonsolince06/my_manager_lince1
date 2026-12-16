import { useId } from 'react'

// o Afonso em boneco (desenhado a partir da foto dele, 16/12): é a cara do assistente
export default function Me ({ size = 40, className = '' }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={'me-av ' + className} width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
    <linearGradient id={id + "bg"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#cfe8ff"/><stop offset="1" stopColor="#8fc3f5"/></linearGradient>
    <radialGradient id={id + "sk"} cx=".45" cy=".4" r=".7"><stop offset="0" stopColor="#e3b48f"/><stop offset="1" stopColor="#c98f68"/></radialGradient>
    <clipPath id={id + "c"}><circle cx="100" cy="100" r="100"/></clipPath>
  </defs>
  <g clipPath={"url(#" + id + "c)"}>
    <rect width="200" height="200" fill={"url(#" + id + "bg)"}/>
    {/* fato */}
    <path d="M22 200 C26 160 52 146 80 140 L100 168 L120 140 C148 146 174 160 178 200Z" fill="#17181c"/>
    {/* camisa */}
    <path d="M80 140 L100 168 L120 140 L114 133 L86 133Z" fill="#fff"/>
    {/* gravata */}
    <path d="M94 146 L106 146 L104 152 L109 186 L100 196 L91 186 L96 152Z" fill="#8a1c2e"/>
    <path d="M94 146 L106 146 L104 152 L96 152Z" fill="#6f1424"/>
    {/* lapelas */}
    <path d="M80 140 L100 168 L88 176 L74 146Z" fill="#26272c"/>
    <path d="M120 140 L100 168 L112 176 L126 146Z" fill="#26272c"/>
    {/* pescoço */}
    <path d="M86 120 L114 120 L114 136 Q100 144 86 136Z" fill="#c08463"/>
    {/* orelhas */}
    <ellipse cx="56" cy="92" rx="8" ry="12" fill="#d29e7a"/><ellipse cx="144" cy="92" rx="8" ry="12" fill="#d29e7a"/>
    {/* cara */}
    <path d="M58 80 Q58 42 100 42 Q142 42 142 80 L141 100 Q138 132 100 136 Q62 132 59 100Z" fill={"url(#" + id + "sk)"}/>
    {/* cabelo */}
    <path d="M53 90 Q44 58 60 38 Q70 16 98 14 Q126 10 142 28 Q158 46 148 90 Q147 72 140 63 Q128 54 118 58 Q100 50 84 56 Q70 54 62 66 Q56 76 53 90Z" fill="#2a1c16"/>
    <path d="M62 40 Q78 14 110 16 Q138 18 146 40 Q132 26 112 28 Q120 34 118 42 Q104 30 88 34 Q74 34 62 40Z" fill="#3d2b21"/>
    <path d="M76 52 Q92 36 118 42 Q102 42 92 50Z" fill="#3d2b21"/>
    <path d="M104 24 Q120 22 132 30" stroke="#5a4033" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    {/* sobrancelhas */}
    <path d="M71 77 Q81 72 91 76" stroke="#2a1c16" strokeWidth="4.2" fill="none" strokeLinecap="round"/>
    <path d="M109 76 Q119 72 129 77" stroke="#2a1c16" strokeWidth="4.2" fill="none" strokeLinecap="round"/>
    {/* olhos */}
    <ellipse cx="81" cy="91" rx="7.5" ry="8" fill="#fff"/><circle cx="82" cy="92" r="5" fill="#3a2518"/><circle cx="83.8" cy="89.8" r="1.8" fill="#fff"/>
    <ellipse cx="119" cy="91" rx="7.5" ry="8" fill="#fff"/><circle cx="118" cy="92" r="5" fill="#3a2518"/><circle cx="119.8" cy="89.8" r="1.8" fill="#fff"/>
    {/* nariz */}
    <path d="M96 106 Q100 110 104 106" stroke="#a96f4e" strokeWidth="2.6" fill="none" strokeLinecap="round"/>
    {/* bigode */}
    <path d="M84 116 Q92 111 100 114 Q108 111 116 116 Q108 115 100 117 Q92 115 84 116Z" fill="#2a1c16"/>
    {/* sorriso */}
    <path d="M83 120 Q100 136 117 120 Z" fill="#fff"/>
    <path d="M83 120 Q100 136 117 120" stroke="#8a4a38" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
    {/* bochechas */}
    <ellipse cx="72" cy="108" rx="7" ry="4" fill="#e08a72" opacity=".35"/><ellipse cx="128" cy="108" rx="7" ry="4" fill="#e08a72" opacity=".35"/>
  </g>
    </svg>
  )
}
