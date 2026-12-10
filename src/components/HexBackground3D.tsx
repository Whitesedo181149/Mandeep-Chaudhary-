import { useEffect, useRef } from 'react';

interface HexCell {
  cx: number;
  cy: number;
  baseElevation: number;
  elevation: number;
  velocity: number;
  tiltX: number;
  tiltY: number;
}

const SQRT3 = Math.sqrt(3);

// Precompute unit hexagon vertices once to eliminate per-frame Math.cos / Math.sin calls
const UNIT_HEX: Array<{ x: number; y: number }> = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 180) * (60 * i - 30);
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

export function HexBackground3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = { x: -9999, y: -9999, active: false };

    let width = window.innerWidth;
    let height = window.innerHeight;
    // Cap DPR at 1.25 for ultra-smooth 60/120fps rendering without visual loss on soft geometric tiles
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let cells: HexCell[] = [];
    let activeIndices: number[] = [];
    let animId = 0;
    let isRunning = false;

    const radius = width < 640 ? 46 : 56;
    const hexW = SQRT3 * radius;
    const hexH = 2 * radius;
    const rowStep = 0.75 * hexH;

    // Static offscreen buffer for the resting hexagon grid (drawn only on resize)
    const staticCanvas = document.createElement('canvas');
    const staticCtx = staticCanvas.getContext('2d', { alpha: false });

    function traceHex(
      targetCtx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number
    ) {
      targetCtx.beginPath();
      targetCtx.moveTo(cx + UNIT_HEX[0].x * r, cy + UNIT_HEX[0].y * r);
      for (let i = 1; i < 6; i++) {
        targetCtx.lineTo(cx + UNIT_HEX[i].x * r, cy + UNIT_HEX[i].y * r);
      }
      targetCtx.closePath();
    }

    function drawHexTile(
      targetCtx: CanvasRenderingContext2D,
      cell: HexCell,
      z: number,
      tx: number,
      ty: number
    ) {
      const extrudePx = z * 15;
      const liftX = -z * 4 + tx * 5;
      const liftY = -extrudePx + ty * 4;

      const tileR = radius - 1.4;
      const topCx = cell.cx + liftX;
      const topCy = cell.cy + liftY;
      const topR = tileR * (1 + z * 0.024);

      // 1. Fast multi-layer soft ambient drop shadow (zero ctx.filter blur overhead)
      if (z > 0.06) {
        const shX = z * 9;
        const shY = z * 13;
        const alpha = Math.min(0.13, z * 0.1);

        traceHex(targetCtx, cell.cx + shX * 1.15, cell.cy + shY * 1.15, tileR + 3);
        targetCtx.fillStyle = `rgba(68, 48, 38, ${(alpha * 0.45).toFixed(3)})`;
        targetCtx.fill();

        traceHex(targetCtx, cell.cx + shX * 0.75, cell.cy + shY * 0.75, tileR + 1);
        targetCtx.fillStyle = `rgba(68, 48, 38, ${(alpha * 0.75).toFixed(3)})`;
        targetCtx.fill();
      }

      // 2. 3D Extruded Side Walls
      if (z > 0.05) {
        const wallFaces = [
          { a: 0, b: 1, shade: '#DED3C4' },
          { a: 1, b: 2, shade: '#CFC1AF' },
          { a: 2, b: 3, shade: '#DBD0C0' },
          { a: 5, b: 0, shade: '#EAE2D7' },
        ];
        for (let f = 0; f < wallFaces.length; f++) {
          const face = wallFaces[f];
          const ua = UNIT_HEX[face.a];
          const ub = UNIT_HEX[face.b];
          targetCtx.beginPath();
          targetCtx.moveTo(topCx + ua.x * topR, topCy + ua.y * topR);
          targetCtx.lineTo(topCx + ub.x * topR, topCy + ub.y * topR);
          targetCtx.lineTo(cell.cx + ub.x * tileR, cell.cy + ub.y * tileR);
          targetCtx.lineTo(cell.cx + ua.x * tileR, cell.cy + ua.y * tileR);
          targetCtx.closePath();
          targetCtx.fillStyle = face.shade;
          targetCtx.fill();
        }
      }

      // 3. Top Hex Face
      traceHex(targetCtx, topCx, topCy, topR);
      if (z > 0.48) {
        const grad = targetCtx.createLinearGradient(
          topCx - topR,
          topCy - topR,
          topCx + topR,
          topCy + topR
        );
        grad.addColorStop(0, '#FDFBF8');
        grad.addColorStop(0.55, '#F7F2EA');
        grad.addColorStop(1, '#ECE3D7');
        targetCtx.fillStyle = grad;
      } else {
        targetCtx.fillStyle = z > 0.2 ? '#F7F3EC' : '#F3EEE6';
      }
      targetCtx.fill();

      // 4. Crisp Architectural Bevel Stroke
      targetCtx.lineWidth = z > 0.5 ? 1.15 : 0.85;
      targetCtx.strokeStyle =
        z > 0.52
          ? `rgba(92, 29, 36, ${Math.min(0.24, (z - 0.42) * 0.25).toFixed(3)})`
          : 'rgba(186, 173, 157, 0.34)';
      targetCtx.stroke();

      // 5. Top-Left Specular Rim Highlight
      if (z > 0.14) {
        targetCtx.beginPath();
        targetCtx.moveTo(topCx + UNIT_HEX[3].x * topR, topCy + UNIT_HEX[3].y * topR);
        targetCtx.lineTo(topCx + UNIT_HEX[4].x * topR, topCy + UNIT_HEX[4].y * topR);
        targetCtx.lineTo(topCx + UNIT_HEX[5].x * topR, topCy + UNIT_HEX[5].y * topR);
        targetCtx.lineWidth = 1.2;
        targetCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.88, 0.32 + z * 0.5).toFixed(3)})`;
        targetCtx.stroke();
      }
    }

    function renderStaticBase() {
      if (!staticCtx) return;
      staticCanvas.width = Math.floor(width * dpr);
      staticCanvas.height = Math.floor(height * dpr);
      staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      staticCtx.fillStyle = '#F5F1EB';
      staticCtx.fillRect(0, 0, width, height);

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        drawHexTile(staticCtx, c, c.baseElevation, 0, 0);
      }
    }

    function buildGrid() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;

      cells = [];
      const cols = Math.ceil(width / hexW) + 3;
      const rows = Math.ceil(height / rowStep) + 3;

      for (let r = -1; r < rows; r++) {
        for (let c = -1; c < cols; c++) {
          const offsetX = r % 2 !== 0 ? hexW / 2 : 0;
          const cx = c * hexW + offsetX;
          const cy = r * rowStep;

          const nx = cx / Math.max(width, 1);
          const ny = cy / Math.max(height, 1);
          const topRightCluster = Math.exp(-((nx - 0.88) ** 2 / 0.055 + (ny - 0.14) ** 2 / 0.07));
          const leftCluster = Math.exp(-((nx - 0.08) ** 2 / 0.04 + (ny - 0.68) ** 2 / 0.08));
          const bottomRightCluster = Math.exp(-((nx - 0.94) ** 2 / 0.04 + (ny - 0.85) ** 2 / 0.06));
          const wave = (Math.sin(c * 0.9 + r * 0.7) * 0.5 + 0.5) * 0.1;
          const baseElevation = Math.min(
            0.42,
            topRightCluster * 0.36 + leftCluster * 0.32 + bottomRightCluster * 0.24 + wave * 0.3
          );

          cells.push({
            cx,
            cy,
            baseElevation,
            elevation: baseElevation,
            velocity: 0,
            tiltX: 0,
            tiltY: 0,
          });
        }
      }

      // Sort once by baseElevation so static layer has proper overlap
      cells.sort((a, b) => a.baseElevation - b.baseElevation);
      renderStaticBase();
    }

    function renderFrame() {
      // Blit pre-rendered static background in a single GPU operation
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.drawImage(staticCanvas, 0, 0);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const influenceRadius = 230;
      const influenceSq = influenceRadius * influenceRadius;
      const springK = 0.18;
      const damping = 0.72;

      activeIndices = [];
      let stillMoving = false;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        let targetElev = cell.baseElevation;
        let targetTiltX = 0;
        let targetTiltY = 0;

        if (mouse.active && !prefersReducedMotion) {
          const dx = cell.cx - mouse.x;
          const dy = cell.cy - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < influenceSq) {
            const dist = Math.sqrt(distSq);
            const norm = 1 - dist / influenceRadius;
            const boost = norm * norm * (3 - 2 * norm) * 0.95; // smoothstep curve
            targetElev = Math.min(1.25, cell.baseElevation + boost);
            const invDist = dist > 1 ? 1 / dist : 0;
            targetTiltX = dx * invDist * boost * 0.85;
            targetTiltY = dy * invDist * boost * 0.85;
          }
        }

        const diff = targetElev - cell.elevation;
        if (Math.abs(diff) > 0.002 || Math.abs(cell.velocity) > 0.002) {
          cell.velocity = (cell.velocity + diff * springK) * damping;
          cell.elevation += cell.velocity;
          cell.tiltX += (targetTiltX - cell.tiltX) * 0.2;
          cell.tiltY += (targetTiltY - cell.tiltY) * 0.2;
          stillMoving = true;
        } else {
          cell.elevation = targetElev;
          cell.velocity = 0;
          cell.tiltX = targetTiltX;
          cell.tiltY = targetTiltY;
        }

        // Only dynamically redraw tiles that are elevated above their resting state
        if (cell.elevation - cell.baseElevation > 0.008) {
          activeIndices.push(i);
        }
      }

      // Sort ONLY the ~15-25 active tiles near the cursor instead of the entire screen
      activeIndices.sort((ia, ib) => cells[ia].elevation - cells[ib].elevation);
      for (let k = 0; k < activeIndices.length; k++) {
        const cell = cells[activeIndices[k]];
        drawHexTile(ctx!, cell, cell.elevation, cell.tiltX, cell.tiltY);
      }

      if (stillMoving || mouse.active) {
        animId = window.requestAnimationFrame(renderFrame);
      } else {
        isRunning = false;
      }
    }

    function startLoop() {
      if (!isRunning && !prefersReducedMotion) {
        isRunning = true;
        animId = window.requestAnimationFrame(renderFrame);
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      startLoop();
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      startLoop();
    };

    const handleResize = () => {
      buildGrid();
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.drawImage(staticCanvas, 0, 0);
    };

    buildGrid();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(staticCanvas, 0, 0);

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      style={{ willChange: 'transform', transform: 'translateZ(0)' }}
    />
  );
}
