import { useId, useState } from "react";

const asset = "/nss-mjcet-official.png";

// Outlines sampled from the eight red spokes in the official NSS artwork.
const spokes = [
  "M65,124 58,123 58,116 59,116 59,111 60,111 60,107 61,107 61,104 63,102 64,96 66,95 68,89 71,86 73,88 77,89 88,100 89,103 91,104 91,106 93,107 95,112 100,111 106,115 106,121 103,125 96,125 92,119 85,121 85,122 82,122 82,123 77,123 77,124Z",
  "M103,62 110,60 110,59 117,59 118,67 119,67 119,78 118,78 116,95 118,95 120,97 121,104 117,108 111,108 108,106 108,104 107,104 108,96 97,92 81,76 84,72 88,71 93,66Z",
  "M169,72 168,75 166,76 166,78 157,87 155,87 152,91 150,91 147,94 142,96 143,103 141,106 133,107 129,104 129,96 131,94 135,93 135,90 134,90 134,87 133,87 133,84 131,81 131,74 130,74 131,58 132,57 144,58 146,60 153,61 153,62 160,64 163,67 167,68 170,71Z",
  "M171,121 160,118 157,122 150,123 146,119 146,113 148,110 150,110 152,108 159,110 160,105 162,104 164,99 173,90 181,84 183,84 185,86 185,88 188,91 188,93 192,99 192,102 194,104 196,114 197,114 197,122 182,123 182,122Z",
  "M147,135 147,133 150,130 157,130 160,133 161,137 166,135 166,134 173,133 173,132 179,132 179,131 197,132 196,143 195,143 192,155 187,166 184,168 184,170 181,170 181,169 177,168 166,157 166,155 163,153 163,151 161,150 161,148 159,147 158,144 151,144 147,141 147,138 146,138 146,135Z",
  "M136,172 138,160 136,160 133,157 133,150 138,146 142,146 146,149 147,156 145,159 148,159 148,160 154,162 155,164 159,165 161,168 163,168 167,172 168,175 173,180 173,182 171,184 169,184 168,186 166,186 165,188 161,189 160,191 155,192 155,193 148,195 148,196 145,196 145,197 136,197 135,196 134,180 135,180 135,172Z",
  "M90,176 100,166 102,166 104,163 106,163 112,159 111,152 116,147 120,147 125,151 124,160 119,161 119,164 120,164 122,170 123,175 124,175 124,183 125,183 125,192 124,192 123,198 105,195 105,194 102,194 100,192 94,191 93,189 89,188 85,183 87,182 87,180Z",
  "M80,135 95,138 95,136 98,133 102,132 102,133 105,133 109,138 109,142 106,146 99,147 96,145 96,148 94,150 93,155 91,156 89,161 85,164 85,166 83,168 81,168 78,172 73,173 63,158 63,155 60,151 60,148 58,145 58,140 57,140 57,137 62,136 62,135Z",
];

export function NssEmblem() {
  const id = useId();
  const [run, setRun] = useState(0);
  const draw = () => setRun(value => value + 1);

  return (
    <button type="button" className="nss-interactive" aria-label="Animate the NSS MJCET emblem"
      onPointerEnter={event => { if (event.pointerType !== "touch") draw(); }}
      onClick={draw}>
      <svg key={run} className="nss-drawing" viewBox="0 0 280 280" aria-hidden="true" data-drawing={run > 0}>
        <defs>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="280" height="280">
            <circle className="nss-ring-ink" cx="140" cy="140" r="115" fill="none" stroke="white" strokeWidth="41"
              transform="rotate(-90 140 140)" pathLength="1" strokeDasharray="1" />
            <g transform="translate(12 12)">{spokes.map((outline,i) => (
              <path key={outline} className="nss-spoke-ink" d={outline}
                fill="white" stroke="white" strokeWidth="2" strokeLinejoin="round" pathLength="1" strokeDasharray="1"
                style={{animationDelay:`${510 + i * 95}ms`}} />
            ))}</g>
          </mask>
        </defs>
        <image className="nss-underprint" href={asset} x="12" y="12" width="256" height="255" />
        {run > 0 && <>
          <circle className="nss-red-outline" cx="140" cy="140" r="130" fill="none" stroke="#ad2935" strokeWidth="2"
            transform="rotate(-90 140 140)" pathLength="1" strokeDasharray="1" />
          <image href={asset} x="12" y="12" width="256" height="255" mask={`url(#${id})`} />
          <image className="nss-complete" href={asset} x="12" y="12" width="256" height="255" />
        </>}
      </svg>
    </button>
  );
}
