import React from "react";

function Skel({ width = "100%", height = 14, radius = 8, style }) {
  return <div className="skel" style={{ width, height, borderRadius: radius, ...style }} />;
}

function Line({ width = "100%", height = 12 }) {
  return <Skel width={width} height={height} />;
}

function CardSkel() {
  return (
    <div className="card card-pad" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <Skel width={40} height={40} radius={10} />
      <Skel width="60%" height={14} />
      <Skel width="40%" height={12} />
    </div>
  );
}

function Row({ cols = 5 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i}><Skel width="80%" height={12} /></td>
      ))}
    </tr>
  );
}

const Skeleton = Object.assign(Skel, { Line, CardSkel, Row });
export default Skeleton;
