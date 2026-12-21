export default function ChristmasDecorations() {
  const flakes = Array.from({ length: 36 }, (_, index) => index);

  return (
    <div className="christmas-decorations" aria-hidden="true">
      <div className="snowfall">
        {flakes.map(index => (
          <span
            key={index}
            style={{
              '--flake': index,
              '--left': `${(index * 29) % 100}%`,
              '--delay': `${-(index * 0.37)}s`,
              '--duration': `${9 + (index % 7)}s`,
              '--size': `${3 + (index % 4)}px`,
            }}
          />
        ))}
      </div>
      <div className="pine-corner pine-top-left">
        <svg viewBox="0 0 260 210">
          <path d="M-20 24 C42 30 86 54 143 102 C184 137 220 157 270 168" />
          {[[14,25,-18],[35,32,-12],[58,40,-8],[82,50,-4],[108,62,4],[132,78,12],[154,94,18],[178,112,24],[204,131,30],[228,150,36],[248,160,42]].map(([x,y,r]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
              <ellipse rx="36" ry="9" />
              <ellipse cx="-11" rx="28" ry="7" />
              <ellipse cx="13" rx="27" ry="7" />
            </g>
          ))}
          <circle cx="42" cy="34" r="7" /><circle cx="112" cy="68" r="7" />
          <circle cx="190" cy="122" r="8" /><circle cx="236" cy="154" r="7" />
        </svg>
      </div>
      <div className="pine-corner pine-top-right">
        <svg viewBox="0 0 260 210">
          <path d="M280 24 C218 30 174 54 117 102 C76 137 40 157 -10 168" />
          {[[246,25,18],[225,32,12],[202,40,8],[178,50,4],[152,62,-4],[128,78,-12],[106,94,-18],[82,112,-24],[56,131,-30],[32,150,-36],[12,160,-42]].map(([x,y,r]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
              <ellipse rx="36" ry="9" />
              <ellipse cx="-11" rx="28" ry="7" />
              <ellipse cx="13" rx="27" ry="7" />
            </g>
          ))}
          <circle cx="218" cy="34" r="7" /><circle cx="148" cy="68" r="7" />
          <circle cx="70" cy="122" r="8" /><circle cx="24" cy="154" r="7" />
        </svg>
      </div>
      <div className="pine-corner pine-bottom-left">
        <svg viewBox="0 0 220 180"><path d="M-20 170 C45 160 74 126 112 82 C140 50 172 28 224 10" />{[[8,158,-28],[32,148,-22],[58,136,-16],[82,122,-8],[106,104,2],[132,82,10],[158,58,18],[184,38,26],[208,20,34]].map(([x,y,r]) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx="34" ry="9"/><ellipse cx="-10" rx="26" ry="7"/><ellipse cx="12" rx="25" ry="7"/></g>)}</svg>
      </div>
      <div className="pine-corner pine-bottom-right">
        <svg viewBox="0 0 220 180"><path d="M240 170 C175 160 146 126 108 82 C80 50 48 28 -4 10" />{[[212,158,28],[188,148,22],[162,136,16],[138,122,8],[114,104,-2],[88,82,-10],[62,58,-18],[36,38,-26],[12,20,-34]].map(([x,y,r]) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx="34" ry="9"/><ellipse cx="-10" rx="26" ry="7"/><ellipse cx="12" rx="25" ry="7"/></g>)}</svg>
      </div>
    </div>
  );
}
