import { useId } from "react";

const BODY = "M140 38C118 46 98 52 82 64C92 98 98 130 98 166C98 232 91 290 90 336Q90 352 106 355C168 364 232 364 294 355Q310 352 310 336C309 290 302 232 302 166C302 130 308 98 318 64C302 52 282 46 260 38C250 92 150 92 140 38Z";
const SLEEVE = "M112 48C92 53 78 60 68 72C46 98 28 130 14 160Q8 174 21 182C40 194 62 202 84 206Q97 207 99 194C103 160 112 100 112 48Z";

/** A T-shirt seen from the front, shaded to look solid. It takes the text colour of whatever holds it. */
export default function HouseShirt() {
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;

  const sleeve = (
    <>
      <path d="M14 166C30 188 66 206 96 200C90 216 74 216 56 209C34 201 12 184 14 166Z" fill="currentColor" />
      <path d="M14 166C30 188 66 206 96 200C90 216 74 216 56 209C34 201 12 184 14 166Z" fill="#000" opacity=".5" />
      <path d={SLEEVE} fill="currentColor" />
      <path d={SLEEVE} fill={url("sleeve")} />
      <g clipPath={url("sleeve-clip")}>
        <path d="M112 84C104 130 96 170 92 214L124 214V84Z" fill="#000" opacity=".5" filter={url("blur")} />
        <path d="M74 76C52 102 36 130 24 156" stroke="#fff" strokeWidth="16" strokeLinecap="round" opacity=".32" filter={url("blur")} />
      </g>
      <path d="M22 148C42 166 70 180 101 184" stroke="#000" strokeWidth="2" opacity=".28" />
      <path d="M21 151C41 169 69 183 100 187" stroke="#fff" strokeWidth="1.500" opacity=".28" />
    </>
  );

  return (
    <svg className="house-shirt" viewBox="0 0 400 372" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}sleeve`} x1="40" y1="70" x2="96" y2="206" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity=".28" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".32" />
        </linearGradient>
        <linearGradient id={`${id}sides`} x1="90" x2="310" gradientUnits="userSpaceOnUse">
          <stop stopColor="#000" stopOpacity=".3" />
          <stop offset=".2" stopColor="#000" stopOpacity="0" />
          <stop offset=".8" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={`${id}fall`} x1="200" y1="40" x2="200" y2="360" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity=".3" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".26" />
        </linearGradient>
        <radialGradient id={`${id}light`} cx="172" cy="128" r="130" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity=".26" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}body-clip`}><path d={BODY} /></clipPath>
        <clipPath id={`${id}sleeve-clip`}><path d={SLEEVE} /></clipPath>
        <filter id={`${id}blur`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9" /></filter>
      </defs>

      {sleeve}
      <g transform="matrix(-1 0 0 1 400 0)">{sleeve}</g>

      {/* The inside of the back, seen through the neck. */}
      <path d="M142 36C168 22 232 22 258 36C250 90 150 90 142 36Z" fill="currentColor" />
      <path d="M142 36C168 22 232 22 258 36C250 90 150 90 142 36Z" fill="#000" opacity=".28" />
      <path d="M150 46C176 38 224 38 250 46C236 84 164 84 150 46Z" fill="#000" opacity=".38" />

      <path d={BODY} fill="currentColor" />
      <path d={BODY} fill={url("fall")} />
      <path d={BODY} fill={url("light")} />
      <path d={BODY} fill={url("sides")} />
      <g clipPath={url("body-clip")} filter={url("blur")}>
        <path d="M296 176C276 214 258 262 262 340" stroke="#000" strokeWidth="16" opacity=".3" />
        <path d="M278 212C254 250 240 296 240 346" stroke="#fff" strokeWidth="14" opacity=".24" />
        <path d="M104 182C124 220 140 270 136 344" stroke="#000" strokeWidth="14" opacity=".24" />
        <path d="M122 214C150 258 160 300 158 348" stroke="#fff" strokeWidth="10" opacity=".12" />
      </g>

      {/* Hem */}
      <path d="M91 334C160 344 240 344 309 334" stroke="#000" strokeWidth="2" opacity=".28" />
      <path d="M91 337C160 347 240 347 309 337" stroke="#fff" strokeWidth="1.500" opacity=".26" />

      {/* Collar */}
      <path d="M126 42C140 118 260 118 274 42" stroke="#000" strokeWidth="7" opacity=".16" />
      <path d="M126 42Q133 32 143 34C156 88 244 88 257 34Q267 32 274 42C258 114 142 114 126 42Z" fill="currentColor" />
      <path d="M126 42Q133 32 143 34C156 88 244 88 257 34Q267 32 274 42C258 114 142 114 126 42Z" fill="#fff" opacity=".16" />
      <path d="M143 36C156 88 244 88 257 36" stroke="#fff" strokeWidth="2.500" opacity=".4" />
    </svg>
  );
}
