import React, { useEffect, useRef } from 'react';
import Matter from 'matter-js';

export const PhysicsBadgeCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const width = el.clientWidth || 320;
    const height = el.clientHeight || 150;

    const engine = Matter.Engine.create({ gravity: { x: 0, y: 0.25 } });
    const render = Matter.Render.create({
      element: el,
      engine,
      options: {
        width,
        height,
        background: 'transparent',
        wireframes: false,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
      },
    });

    const wallThickness = 24;
    const ground = Matter.Bodies.rectangle(width / 2, height + wallThickness / 2, width, wallThickness, {
      isStatic: true,
      render: { visible: false },
    });
    const leftWall = Matter.Bodies.rectangle(-wallThickness / 2, height / 2, wallThickness, height, {
      isStatic: true,
      render: { visible: false },
    });
    const rightWall = Matter.Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height, {
      isStatic: true,
      render: { visible: false },
    });

    const nodeA = Matter.Bodies.circle(width * 0.28, 34, 16, {
      restitution: 0.72,
      render: { fillStyle: '#2563EB', strokeStyle: '#93C5FD', lineWidth: 1.5 },
    });
    const nodeB = Matter.Bodies.polygon(width * 0.52, 24, 6, 18, {
      restitution: 0.68,
      render: { fillStyle: '#151D2B', strokeStyle: '#3B82F6', lineWidth: 1.5 },
    });
    const nodeC = Matter.Bodies.circle(width * 0.75, 40, 13, {
      restitution: 0.78,
      render: { fillStyle: '#0E131B', strokeStyle: '#38BDF8', lineWidth: 1.5 },
    });

    Matter.World.add(engine.world, [ground, leftWall, rightWall, nodeA, nodeB, nodeC]);

    const runner = Matter.Runner.create();
    Matter.Runner.run(runner, engine);
    Matter.Render.run(render);

    return () => {
      Matter.Render.stop(render);
      Matter.Runner.stop(runner);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
      render.canvas.remove();
    };
  }, []);

  return <div ref={containerRef} className="w-full h-36 rounded-2xl overflow-hidden pointer-events-none" />;
};
