import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import htm from 'htm';
import { 
    Play, RotateCcw, Target, Info, CheckCircle2, XCircle, 
    Calculator, ArrowLeft, LayoutGrid, Atom, Zap, 
    Thermometer, Waves, ChevronRight, Trophy, GraduationCap,
    Wind, Shield, FastForward
} from 'lucide-react';

const html = htm.bind(React.createElement);

const ASSETS = {
    physicsBg: 'assets/physics-background.webp',
    ball: 'assets/projectile-ball.webp',
    launcher: 'assets/cannon-launcher.webp',
    target: 'assets/target-marker.webp',
    johnnyBg: 'assets/golden-gate-side-view-webp.webp',
    ethan: 'assets/ethan-jet-ski-webp.webp',
    relic: 'assets/eternal-flame-webp.webp',
    bridge: 'assets/golden-gate-side-view-webp.webp',
    mafiaBoat: 'assets/mafia-speedboat-webp.webp',
    cloud: 'assets/cartoon-cloud-webp.webp',
    carRed: 'assets/supercar-red-top-webp.webp',
    carBlue: 'assets/supercar-blue-top-webp.webp',
    track: 'assets/drag-strip-top-webp.webp'
};

const GROUND_Y_OFFSET = 100;

// --- DRAG RACE GAME COMPONENT ---
const DragRaceGame = ({ onBack }) => {
    const trackLength = 1000; // meters
    const [car1, setCar1] = useState({ mass: 1200, force: 24000, name: 'Red Fury', color: 'red' });
    const [car2, setCar2] = useState({ mass: 1500, force: 30000, name: 'Blue Bolt', color: 'blue' });
    const [prediction, setPrediction] = useState({ winner: '', timeDiff: '' });
    const [gameState, setGameState] = useState('input'); // 'input', 'simulating', 'result'
    const [result, setResult] = useState(null);
    const [images, setImages] = useState({});
    
    const canvasRef = useRef(null);
    const simTimeRef = useRef(0);
    const requestRef = useRef();
    const startTimeRef = useRef();
    const raceFinishedRef = useRef(null);

    useEffect(() => {
        const loadImages = async () => {
            const loaded = {};
            const promises = Object.entries(ASSETS).map(([key, src]) => {
                return new Promise((resolve) => {
                    const img = new Image();
                    img.src = src;
                    img.onload = () => { loaded[key] = img; resolve(); };
                    img.onerror = () => resolve(); 
                });
            });
            await Promise.all(promises);
            setImages(loaded);
        };
        loadImages();
    }, []);

    const theoreticalTimes = useMemo(() => {
        const a1 = car1.force / car1.mass;
        const a2 = car2.force / car2.mass;
        const t1 = Math.sqrt((2 * trackLength) / a1);
        const t2 = Math.sqrt((2 * trackLength) / a2);
        
        let winner = 'TIE';
        if (Math.abs(t1 - t2) > 0.05) {
            winner = t1 < t2 ? 'Red Fury' : 'Blue Bolt';
        }
        
        return { t1, t2, diff: Math.abs(t1 - t2), winner };
    }, [car1, car2]);

    const generateNewChallenge = () => {
        const m1 = Math.floor(Math.random() * 800) + 800;   // 800–1600 kg
        const f1 = Math.floor(Math.random() * 20000) + 15000; // 15000–35000 N  → a ≈ 10–44 m/s²
        const m2 = Math.floor(Math.random() * 800) + 800;
        const f2 = Math.floor(Math.random() * 20000) + 15000;
        setCar1(prev => ({ ...prev, mass: m1, force: f1 }));
        setCar2(prev => ({ ...prev, mass: m2, force: f2 }));
        setPrediction({ winner: '', timeDiff: '' });
        setGameState('input');
        setResult(null);
        simTimeRef.current = 0;
        startTimeRef.current = null;
        raceFinishedRef.current = null;
    };

    const startSimulation = () => {
        let diffInput = parseFloat(prediction.timeDiff);
        
        // Handle TIE explicitly: if player clicked TIE, treat empty/invalid timeDiff as 0
        if (prediction.winner === 'TIE' && isNaN(diffInput)) {
            diffInput = 0;
            setPrediction(p => ({...p, timeDiff: '0.00'}));
        }

        if (isNaN(diffInput) || !prediction.winner) return;
        
        const isCorrectWinner = prediction.winner === theoreticalTimes.winner;
        const isCorrectDiff = Math.abs(diffInput - theoreticalTimes.diff) < 0.2;
        
        setResult({ success: isCorrectWinner && isCorrectDiff, actualWinner: theoreticalTimes.winner, actualDiff: theoreticalTimes.diff });
        startTimeRef.current = null;
        setGameState('simulating');
    };

    const animate = (time) => {
        if (gameState === 'simulating') {
            if (!startTimeRef.current) startTimeRef.current = time;
            const elapsed = (time - startTimeRef.current) / 1000;
            simTimeRef.current = elapsed;
            
            const a1 = car1.force / car1.mass;
            const a2 = car2.force / car2.mass;
            const d1 = 0.5 * a1 * elapsed * elapsed;
            const d2 = 0.5 * a2 * elapsed * elapsed;
            
            const bothFinished = d1 >= trackLength && d2 >= trackLength;
            if (bothFinished && !raceFinishedRef.current) raceFinishedRef.current = time;
            // Show results 1s after both cars cross the line
            if (raceFinishedRef.current && (time - raceFinishedRef.current) > 1000) setGameState('result');
            else if (elapsed > 60) setGameState('result');
        }
        
        if (canvasRef.current) draw(canvasRef.current.getContext('2d'), canvasRef.current);
        requestRef.current = requestAnimationFrame(animate);
    };

    useEffect(() => {
        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current);
    }, [gameState, prediction, images, car1, car2]);

    const draw = (ctx, canvas) => {
        const w = canvas.width = window.innerWidth, h = canvas.height = window.innerHeight;
        const pxPerMeter = 6; // pixels per meter — fits 1000m in ~6000px of scroll
        const trackW = 300;
        const laneW = trackW / 2;
        const trackX = w / 2 - trackW / 2;
        
        const t = simTimeRef.current;
        const a1 = car1.force / car1.mass;
        const a2 = car2.force / car2.mass;
        const d1 = Math.min(trackLength, 0.5 * a1 * t * t);
        const d2 = Math.min(trackLength, 0.5 * a2 * t * t);
        
        // Camera ALWAYS follows the faster car (higher distance)
        const leadDist = Math.max(d1, d2);
        // Cars are drawn at world Y = -(dist * pxPerMeter) (moving upward).
        // After ctx.translate(0, cameraOffset), screen Y = worldY + cameraOffset.
        // We want lead car to appear at screenY = h * 0.6:
        //   h * 0.6 = -(leadDist * pxPerMeter) + cameraOffset
        //   cameraOffset = h * 0.6 + leadDist * pxPerMeter
        const cameraOffset = h * 0.6 + leadDist * pxPerMeter;

        // Background
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(0, cameraOffset);  // shifts world so lead car is at ~60% screen height

        // Track bounds in world coords
        const trackTop = -(trackLength * pxPerMeter) - 80;  // a little above finish
        const trackBottom = 80;  // a little below start
        const trackTotalH = trackBottom - trackTop;

        // Grass / ground behind everything (visible area only)
        const screenTop = -cameraOffset;
        const screenBottom = -cameraOffset + h;
        ctx.fillStyle = '#1a3a1a';
        ctx.fillRect(0, screenTop - 50, w, h + 100);

        // Track surface — tile from start (Y=0) to finish (Y = -trackLength*pxPerMeter)
        if (images.track) {
            const tileH = 600;
            // Tiles go from trackBottom down to trackTop (negative Y = upward on track)
            for (let y = trackBottom; y > trackTop; y -= tileH) {
                ctx.drawImage(images.track, trackX, y - tileH, trackW, tileH);
            }
        } else {
            ctx.fillStyle = '#2d2d3f';
            ctx.fillRect(trackX, trackTop, trackW, trackTotalH);
            // Lane divider
            ctx.setLineDash([20, 20]);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(w / 2, trackTop);
            ctx.lineTo(w / 2, trackBottom);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Track edge barriers (only visible portion)
        const barrierStart = Math.max(trackTop, screenTop - 60);
        const barrierEnd = Math.min(trackBottom, screenBottom + 60);
        const firstStripe = Math.floor(barrierStart / 30) * 30;
        for (let y = firstStripe; y < barrierEnd; y += 30) {
            const isEven = Math.floor(y / 30) % 2 === 0;
            ctx.fillStyle = isEven ? '#cc0000' : '#ffffff';
            ctx.fillRect(trackX - 8, y, 8, 30);
            ctx.fillStyle = isEven ? '#ffffff' : '#cc0000';
            ctx.fillRect(trackX + trackW, y, 8, 30);
        }

        // Start line
        const startLineY = 0;
        for (let i = 0; i < Math.ceil(trackW / 20); i++) {
            ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
            ctx.fillRect(trackX + i * 20, startLineY - 10, 20, 20);
        }
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 14px Inter';
        ctx.fillText('START', w / 2, startLineY + 30);

        // Finish line
        const finishLineY = -(trackLength * pxPerMeter);
        for (let i = 0; i < Math.ceil(trackW / 20); i++) {
            ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
            ctx.fillRect(trackX + i * 20, finishLineY - 10, 20, 20);
        }
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 14px Inter';
        ctx.fillText(`FINISH — ${trackLength}m`, w / 2, finishLineY - 20);

        // Distance markers every 100m
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.font = '11px Inter'; ctx.textAlign = 'right';
        for (let m = 100; m < trackLength; m += 100) {
            const my = -(m * pxPerMeter);
            ctx.fillText(`${m}m`, trackX - 10, my + 4);
            ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(trackX, my); ctx.lineTo(trackX + trackW, my); ctx.stroke();
        }

        // Draw cars
        const carW = 55, carH = 100;
        const lane1X = trackX + laneW / 2;  // center of left lane
        const lane2X = trackX + laneW + laneW / 2; // center of right lane

        const drawCar = (img, laneX, dist, label, isHorizontalImg) => {
            const carY = -(dist * pxPerMeter);
            if (img) {
                ctx.save();
                ctx.translate(laneX, carY);
                if (isHorizontalImg) {
                    // Red car sprite faces left — rotate 90° CW so front points up
                    ctx.rotate(Math.PI / 2);
                    ctx.drawImage(img, -carH / 2, -carW / 2, carH, carW);
                } else {
                    // Blue car sprite already faces up — draw directly, no flip needed
                    ctx.drawImage(img, -carW / 2, -carH / 2, carW, carH);
                }
                ctx.restore();
            } else {
                ctx.fillStyle = '#888';
                ctx.fillRect(laneX - carW / 2, carY - carH / 2, carW, carH);
            }
            // Label
            ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 11px Inter';
            ctx.fillText(label, laneX, carY + carH / 2 + 18);
        };

        // Red car is horizontal asset (width > height), Blue car is vertical (height > width)
        drawCar(images.carRed, lane1X, d1, car1.name, true);
        drawCar(images.carBlue, lane2X, d2, car2.name, false);

        ctx.restore();

        // HUD overlay (fixed on screen) — during simulation
        if (gameState === 'simulating') {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            roundRect(ctx, 20, 20, 260, 155, 16);
            ctx.fill();
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
            roundRect(ctx, 20, 20, 260, 155, 16);
            ctx.stroke();

            ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'left'; ctx.font = '11px Inter';
            ctx.fillText(`Track: ${trackLength}m`, 40, 48);
            ctx.fillText(`Time: ${t.toFixed(2)}s`, 160, 48);
            
            ctx.fillStyle = '#ef4444'; ctx.font = 'bold 13px Inter';
            ctx.fillText(car1.name, 40, 75);
            ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter';
            ctx.fillText(`${car1.mass}kg · ${(car1.force/1000).toFixed(1)}kN · ${d1.toFixed(0)}m`, 40, 93);

            ctx.fillStyle = '#3b82f6'; ctx.font = 'bold 13px Inter';
            ctx.fillText(car2.name, 40, 120);
            ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter';
            ctx.fillText(`${car2.mass}kg · ${(car2.force/1000).toFixed(1)}kN · ${d2.toFixed(0)}m`, 40, 138);
        }
    };

    // Helper for rounded rectangles
    const roundRect = (ctx, x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    };

    return html`
        <div className="relative w-full h-screen overflow-hidden text-slate-100 font-sans">
            <canvas ref=${canvasRef} className="w-full h-full" />
            <button onClick=${onBack} className="absolute top-6 left-6 flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 rounded-full border border-slate-700 transition-all text-sm font-bold z-50 backdrop-blur-md">
                <${ArrowLeft} size=${16} /> Menu
            </button>

            ${gameState === 'input' && html`
                <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-6 z-40">
                    <div className="w-full max-w-md bg-slate-900/95 border border-slate-700 p-8 rounded-3xl shadow-2xl">
                        <h2 className="text-2xl font-black mb-2 text-white uppercase tracking-tight">Supercar Drag Race</h2>
                        <p className="text-slate-500 text-sm mb-6">Predict the winner and the time difference using F = ma</p>

                        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 mb-6 space-y-4">
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Track: ${trackLength}m</div>
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                                <div className="w-3 h-3 rounded-full bg-red-500 shrink-0" />
                                <div>
                                    <div className="text-sm font-bold text-red-400">${car1.name}</div>
                                    <div className="text-xs text-slate-400">Mass: <span className="text-white font-mono">${car1.mass} kg</span> · Force: <span className="text-white font-mono">${(car1.force/1000).toFixed(1)} kN</span></div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                <div className="w-3 h-3 rounded-full bg-blue-500 shrink-0" />
                                <div>
                                    <div className="text-sm font-bold text-blue-400">${car2.name}</div>
                                    <div className="text-xs text-slate-400">Mass: <span className="text-white font-mono">${car2.mass} kg</span> · Force: <span className="text-white font-mono">${(car2.force/1000).toFixed(1)} kN</span></div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-3">Who wins?</label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button onClick=${() => setPrediction(p => ({...p, winner: car1.name}))} className=${`py-3 rounded-xl font-bold border-2 transition-all text-xs sm:text-sm ${prediction.winner === car1.name ? 'border-red-500 bg-red-500/20 text-red-400' : 'border-slate-800 bg-slate-950 text-slate-500 hover:border-slate-700'}`}>RED FURY</button>
                                    <button onClick=${() => setPrediction(p => ({...p, winner: car2.name}))} className=${`py-3 rounded-xl font-bold border-2 transition-all text-xs sm:text-sm ${prediction.winner === car2.name ? 'border-blue-500 bg-blue-500/20 text-blue-400' : 'border-slate-800 bg-slate-950 text-slate-500 hover:border-slate-700'}`}>BLUE BOLT</button>
                                    <button onClick=${() => setPrediction(p => ({...p, winner: 'TIE'}))} className=${`py-3 rounded-xl font-bold border-2 transition-all text-xs sm:text-sm ${prediction.winner === 'TIE' ? 'border-slate-400 bg-slate-400/20 text-slate-200' : 'border-slate-800 bg-slate-950 text-slate-500 hover:border-slate-700'}`}>TIE</button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-3">By how many seconds? (Δt = 0 for tie)</label>
                                <input type="number" step="0.01" value=${prediction.timeDiff} onInput=${(e) => setPrediction(p => ({...p, timeDiff: e.target.value}))} placeholder="0.00" className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                            </div>

                            <button onClick=${startSimulation} disabled=${!prediction.winner || (prediction.winner !== 'TIE' && !prediction.timeDiff)} className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-xl font-black text-lg transition-all shadow-lg active:scale-95 uppercase tracking-wider">START RACE</button>
                        </div>
                    </div>
                </div>
            `}

            ${gameState === 'result' && html`
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center z-50 w-full max-w-lg px-6">
                    <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700 p-10 rounded-[2.5rem] shadow-2xl">
                        ${result.success ? html`
                            <div>
                                <${CheckCircle2} size=${80} className="text-emerald-500 mx-auto mb-4" />
                                <h2 className="text-5xl font-black text-white uppercase tracking-tighter">Perfect!</h2>
                                <p className="text-slate-400 mt-2 text-lg">Your dynamics calculations are spot on.</p>
                            </div>
                        ` : html`
                            <div>
                                <${XCircle} size=${80} className="text-red-500 mx-auto mb-4" />
                                <h2 className="text-5xl font-black text-white uppercase tracking-tighter">Incorrect</h2>
                                <div className="mt-6 space-y-2 bg-slate-950/50 p-6 rounded-2xl border border-slate-800">
                                    <div className="flex justify-between text-sm"><span className="text-slate-500">Winner:</span> <span className="text-white font-bold uppercase">${result.actualWinner}</span></div>
                                    <div className="flex justify-between text-sm"><span className="text-slate-500">Time Diff:</span> <span className="text-white font-bold font-mono">${result.actualDiff.toFixed(2)}s</span></div>
                                </div>
                            </div>
                        `}
                        <button onClick=${generateNewChallenge} className="mt-8 w-full bg-white text-slate-950 hover:bg-slate-100 py-4 rounded-xl font-black text-xl transition-all shadow-lg active:scale-95 uppercase tracking-wider">NEW RACE</button>
                    </div>
                </div>
            `}
        </div>
    `;
};

// --- JOHNNY ENERGY GAME COMPONENT ---
const JohnnyEnergyGame = ({ onBack }) => {
    const [height, setHeight] = useState(Math.floor(Math.random() * 201) + 100); // 100-300m
    const [prediction, setPrediction] = useState('');
    const [gameState, setGameState] = useState('intro'); // 'intro', 'input', 'simulating', 'result'
    const [result, setResult] = useState(null);
    const [images, setImages] = useState({});
    const [clouds, setClouds] = useState(() => Array.from({ length: 8 }).map(() => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * 250,
        speed: 0.2 + Math.random() * 0.8,
        scale: 0.4 + Math.random() * 0.8
    })));
    
    // Box state: Position and Size
    const [boxState, setBoxState] = useState({
        x: window.innerWidth / 2 - 140,
        y: window.innerHeight - 180,
        w: 280,
        isDragging: false,
        isResizing: false,
        startX: 0,
        startY: 0,
        startW: 0,
        startBoxX: 0,
        startBoxY: 0
    });

    const g = 9.81;

    const canvasRef = useRef(null);
    const simTimeRef = useRef(0);
    const requestRef = useRef();
    const startTimeRef = useRef();

    useEffect(() => {
        const loadImages = async () => {
            const loaded = {};
            const promises = Object.entries(ASSETS).map(([key, src]) => {
                return new Promise((resolve) => {
                    const img = new Image();
                    img.src = src;
                    img.onload = () => { loaded[key] = img; resolve(); };
                    img.onerror = () => resolve(); 
                });
            });
            await Promise.all(promises);
            setImages(loaded);
        };
        loadImages();
    }, []);

    const theoreticalVelocity = useMemo(() => {
        return (height - 2 * g) / 2;
    }, [height]);

    const startSimulation = () => {
        const guess = parseFloat(prediction);
        if (isNaN(guess)) return;
        const isCorrect = Math.abs(guess - theoreticalVelocity) < 0.5;
        setResult({ success: isCorrect, actual: theoreticalVelocity });
        startTimeRef.current = null;
        setGameState('simulating');
    };

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (boxState.isDragging) {
                setBoxState(prev => ({ ...prev, x: prev.startBoxX + (e.clientX - boxState.startX), y: prev.startBoxY + (e.clientY - boxState.startY) }));
            } else if (boxState.isResizing) {
                setBoxState(prev => ({ ...prev, w: Math.max(180, prev.startW + (e.clientX - boxState.startX)) }));
            }
        };
        const handleMouseUp = () => setBoxState(prev => ({ ...prev, isDragging: false, isResizing: false }));
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
    }, [boxState]);

    const animate = (time) => {
        if (gameState === 'simulating') {
            if (!startTimeRef.current) startTimeRef.current = time;
            const elapsed = (time - startTimeRef.current) / 1000;
            simTimeRef.current = elapsed;
            
            const v_user = parseFloat(prediction);
            const relicDistY = (v_user * elapsed + 0.5 * g * elapsed * elapsed);
            if (relicDistY >= height || elapsed > 5) setGameState('result');
        }
        
        setClouds(prev => prev.map(c => ({
            ...c, x: c.x + c.speed > window.innerWidth + 150 ? -150 : c.x + c.speed
        })));

        if (canvasRef.current) draw(canvasRef.current.getContext('2d'), canvasRef.current);
        requestRef.current = requestAnimationFrame(animate);
    };

    useEffect(() => {
        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current);
    }, [gameState, prediction, images, clouds, boxState]);

    const draw = (ctx, canvas) => {
        const w = canvas.width = window.innerWidth, h = canvas.height = window.innerHeight;
        
        // Background Sky
        ctx.fillStyle = '#bae6fd'; 
        ctx.fillRect(0, 0, w, h);

        // Bridge Logic
        const roadY = h * 0.65; // Horizontal bridge deck line
        const visualWaterY = h * 0.92; // Fixed water level for layout consistency
        const physicsScale = (visualWaterY - roadY) / height; // Dynamic scale to map physics height to visual height

        const bridgeW = 1600;
        const bridgeH = 800;

        if (images.bridge) {
            const deckRatio = 0.66; 
            const drawX = w / 2 - bridgeW / 2;
            const drawY = roadY - (bridgeH * deckRatio);
            ctx.drawImage(images.bridge, drawX, drawY, bridgeW, bridgeH);
        }

        // Animated Clouds
        if (images.cloud) {
            clouds.forEach(c => ctx.drawImage(images.cloud, c.x, c.y, 120 * c.scale, 80 * c.scale));
        }

        // Character Positioning
        const johnnyPos = { x: w * 0.3, y: roadY - 5 }; 
        const waterY = visualWaterY; // Use the fixed water level

        // Water
        ctx.fillStyle = '#1d4ed8'; 
        ctx.fillRect(0, waterY, w, h - waterY);
        
        // Johnny
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(johnnyPos.x, johnnyPos.y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Inter'; ctx.textAlign = 'center'; ctx.fillText("JOHNNY", johnnyPos.x, johnnyPos.y - 18);

        const t = simTimeRef.current;
        const ethanStartDist = 30; // meters from drop point
        const ethanSpeed = 15; // m/s
        const dropPointX = johnnyPos.x;
        
        // Horizontal Scaling
        const hScale = 12; 
        const ethanX = dropPointX + (ethanStartDist - ethanSpeed * t) * hScale; 
        const mafiaX = ethanX + 120; // Maintain tight pursuit distance

        if (images.mafiaBoat) ctx.drawImage(images.mafiaBoat, mafiaX - 60, waterY - 50, 140, 60);
        if (images.ethan) ctx.drawImage(images.ethan, ethanX - 45, waterY - 60, 90, 60);
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 12px Inter';
        ctx.fillText("MAFIA", mafiaX, waterY - 65);
        ctx.fillText("ETHAN", ethanX, waterY - 75);

        if (gameState === 'simulating' || gameState === 'result') {
            const v_user = parseFloat(prediction);
            const simT = gameState === 'result' ? Math.min(simTimeRef.current, 5) : simTimeRef.current;
            const relicDistY = (v_user * simT + 0.5 * g * simT * simT);
            const relicY = johnnyPos.y + 10 + relicDistY * physicsScale; // Use physicsScale
            if (relicDistY < height && images.relic) ctx.drawImage(images.relic, johnnyPos.x - 15, relicY - 20, 30, 40);
        }

        // HUD - Top Middle
        ctx.fillStyle = '#1e293b'; ctx.textAlign = 'center'; ctx.font = 'black 18px Inter';
        ctx.fillText(`Drop Height: ${height}m`, w / 2, 40);
        ctx.fillText(`Time Window: 2.0s`, w / 2, 65);
    };

    return html`
        <div className="relative w-full h-screen overflow-hidden text-slate-100 font-sans">
            <canvas ref=${canvasRef} className="w-full h-full" />
            <button onClick=${onBack} className="absolute top-6 left-6 flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 rounded-full border border-slate-700 transition-all text-sm font-bold z-50 backdrop-blur-md">
                <${ArrowLeft} size=${16} /> Menu
            </button>

            ${gameState === 'intro' && html`
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6 z-40">
                    <div className="max-w-xl bg-slate-900 border border-slate-700 p-8 rounded-3xl shadow-2xl text-center">
                        <h2 className="text-3xl font-black mb-4 text-red-500 uppercase tracking-widest">Johnny Energy: High Speed Hand-off</h2>
                        <div className="bg-slate-950/50 p-6 rounded-2xl border border-slate-800 mb-6 text-left">
                            <p className="text-slate-300 mb-4 leading-relaxed">Johnny is on the <span className="text-red-500 font-bold">Golden Gate Bridge</span>. Mafia speedboats are closing in on Ethan below!</p>
                            <p className="text-slate-300 mb-4 leading-relaxed">Ethan is <span className="text-blue-400 font-bold">30m away</span> from the drop zone, speeding at <span className="text-emerald-400 font-bold">15 m/s</span>.</p>
                            <p className="text-slate-300 leading-relaxed">You must throw the <span className="text-amber-400 font-bold">Eternal Flame</span> downward so it reaches Ethan in <span className="text-red-400 font-bold">exactly 2.0 seconds</span>.</p>
                        </div>
                        <button onClick=${() => setGameState('input')} className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4 rounded-2xl font-black text-xl transition-all shadow-lg active:scale-95">CALCULATE & THROW</button>
                    </div>
                </div>
            `}

            ${(gameState === 'input' || gameState === 'simulating') && html`
                <div className="absolute z-10 select-none" style=${{ top: boxState.y + 'px', left: boxState.x + 'px', width: boxState.w + 'px' }}>
                    <div className="ui-panel p-3 rounded-2xl shadow-2xl flex flex-col gap-3 border border-slate-700 bg-slate-900/95 backdrop-blur-md relative">
                        <div onMouseDown=${(e) => setBoxState(p => ({...p, isDragging:true, startX:e.clientX, startY:e.clientY, startBoxX:p.x, startBoxY:p.y}))} className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-700 hover:bg-slate-600 px-4 py-1 rounded-full cursor-move text-[9px] uppercase font-bold text-slate-300 border border-slate-600 shadow-lg">Move</div>
                        <div className="text-center">
                            <span className="text-[9px] font-bold text-slate-500 uppercase block tracking-widest">Required Velocity (v₀)</span>
                            <div className="flex gap-2 mt-2">
                                <input type="number" disabled=${gameState !== 'input'} value=${prediction} onInput=${(e) => setPrediction(e.target.value)} placeholder="v₀..." className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                ${gameState === 'input' ? html`<button onClick=${startSimulation} disabled=${!prediction} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl font-bold text-xs shrink-0">LAUNCH</button>` : html`<div className="bg-slate-800 text-slate-400 px-4 py-2 rounded-xl font-bold animate-pulse text-xs flex items-center">THROWING...</div>`}
                            </div>
                        </div>
                        <div onMouseDown=${(e) => { e.stopPropagation(); setBoxState(p => ({...p, isResizing:true, startX:e.clientX, startW:p.w})); }} className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize group"><div className="absolute bottom-1 right-1 w-2 h-2 border-r-2 border-b-2 border-slate-600 group-hover:border-blue-400 transition-colors" /></div>
                    </div>
                </div>
            `}

            ${gameState === 'result' && html`
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none z-50">
                    ${result.success ? html`
                        <div className="animate-in zoom-in duration-500">
                            <${CheckCircle2} size=${80} className="text-green-500 mx-auto mb-2 drop-shadow-2xl" />
                            <h2 className="text-6xl font-black text-white drop-shadow-lg tracking-tighter uppercase">Saved!</h2>
                            <p className="text-xl text-slate-200 mt-2 font-medium">The world is safe... for now.</p>
                        </div>
                    ` : html`
                        <div className="animate-in shake duration-500">
                            <${XCircle} size=${80} className="text-red-500 mx-auto mb-2 drop-shadow-2xl" />
                            <h2 className="text-6xl font-black text-white drop-shadow-lg tracking-tighter uppercase">Failed</h2>
                            <p className="text-xl text-slate-200 mt-2">The mafia got the flame.</p>
                            <div className="bg-slate-900/80 backdrop-blur-md p-3 rounded-2xl mt-4 border border-slate-700 font-bold text-sm">Needed: ${result.actual.toFixed(2)} m/s</div>
                        </div>
                    `}
                    <button onClick=${() => { setHeight(Math.floor(Math.random() * 201) + 100); setGameState('input'); setPrediction(''); simTimeRef.current = 0; }} className="mt-8 bg-white text-slate-950 hover:bg-slate-200 px-8 py-3 rounded-2xl font-black text-lg pointer-events-auto transition-all shadow-2xl">RETRY</button>
                </div>
            `}
        </div>
    `;
};

// --- PROJECTILE LAB COMPONENT ---
const ProjectileLabGame = ({ onBack }) => {
    const [params, setParams] = useState({ v0: 20, theta: 45, g: 9.81, planetName: 'Earth' });
    const [prediction, setPrediction] = useState('');
    const [gameState, setGameState] = useState('input');
    const [result, setResult] = useState(null);
    const [images, setImages] = useState({});
    const [zoom, setZoom] = useState(10);
    const [boxState, setBoxState] = useState({ x: 20, y: 120, w: 300, isDragging: false, isResizing: false, startX: 0, startY: 0, startW: 0, startBoxX: 0, startBoxY: 0 });

    const canvasRef = useRef(null);
    const simTimeRef = useRef(0);
    const requestRef = useRef();
    const startTimeRef = useRef();

    useEffect(() => {
        const loadImages = async () => {
            const loaded = {};
            const promises = Object.entries(ASSETS).map(([key, src]) => {
                return new Promise((resolve) => {
                    const img = new Image();
                    img.src = src;
                    img.onload = () => { loaded[key] = img; resolve(); };
                    img.onerror = () => resolve(); 
                });
            });
            await Promise.all(promises);
            setImages(loaded);
        };
        loadImages();
    }, []);

    const theoreticalRange = useMemo(() => {
        const angleRad = (params.theta * Math.PI) / 180;
        return (Math.pow(params.v0, 2) * Math.sin(2 * angleRad)) / params.g;
    }, [params]);

    const generateNewChallenge = () => {
        const planets = [{ name: 'Earth', g: 9.81 }, { name: 'Moon', g: 1.62 }, { name: 'Mars', g: 3.71 }, { name: 'Jupiter', g: 24.79 }];
        const planet = planets[Math.floor(Math.random() * planets.length)];
        setParams({ v0: Math.floor(Math.random() * 26) + 10, theta: Math.floor(Math.random() * 70) + 10, g: planet.g, planetName: planet.name });
        setPrediction(''); setGameState('input'); setResult(null); simTimeRef.current = 0; startTimeRef.current = null;
    };

    const startSimulation = () => {
        const guess = parseFloat(prediction);
        if (isNaN(guess)) return;
        setResult({ success: Math.abs(guess - theoreticalRange) < 1.0, actual: theoreticalRange });
        startTimeRef.current = null; setGameState('simulating');
    };

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (boxState.isDragging) {
                setBoxState(prev => ({ ...prev, x: prev.startBoxX + (e.clientX - boxState.startX), y: prev.startBoxY + (e.clientY - boxState.startY) }));
            } else if (boxState.isResizing) {
                setBoxState(prev => ({ ...prev, w: Math.max(180, prev.startW + (e.clientX - boxState.startX)) }));
            }
        };
        const handleMouseUp = () => setBoxState(prev => ({ ...prev, isDragging: false, isResizing: false }));
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
    }, [boxState]);

    const animate = (time) => {
        if (gameState === 'simulating') {
            if (!startTimeRef.current) startTimeRef.current = time;
            const elapsed = (time - startTimeRef.current) / 1000;
            const totalTime = (2 * params.v0 * Math.sin((params.theta * Math.PI) / 180)) / params.g;
            simTimeRef.current = Math.min(elapsed * 2, totalTime);
            if (elapsed * 2 >= totalTime) setGameState('result');
        }
        if (canvasRef.current) draw(canvasRef.current.getContext('2d'), canvasRef.current);
        requestRef.current = requestAnimationFrame(animate);
    };

    useEffect(() => {
        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current);
    }, [gameState, params, prediction, result, images, zoom, boxState]);

    const draw = (ctx, canvas) => {
        const w = canvas.width = window.innerWidth, h = canvas.height = window.innerHeight;
        const groundY = h - GROUND_Y_OFFSET, startX = 80;
        
        // Brightened background
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
        if (images.physicsBg) { 
            ctx.globalAlpha = 0.6; // Increased from 0.4
            ctx.drawImage(images.physicsBg, 0, 0, w, h); 
            ctx.globalAlpha = 1.0; 
        }
        
        // Brighter grid lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'; ctx.lineWidth = 1;
        const interval = zoom < 2 ? 100 : (zoom < 10 ? 50 : 10);
        for (let m = 0; m <= 2000; m += interval) {
            const x = startX + m * zoom; if (x > w) break;
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, groundY); ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'; ctx.font = '10px Inter'; ctx.fillText(`${m}m`, x, groundY - 10);
        }

        // Brightened ground
        ctx.fillStyle = 'rgba(51, 65, 85, 0.9)'; ctx.fillRect(0, groundY, w, GROUND_Y_OFFSET);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();
        const angleRad = (params.theta * Math.PI) / 180;
        if (prediction && !isNaN(parseFloat(prediction))) {
            const gX = startX + parseFloat(prediction) * zoom;
            if (images.target) ctx.drawImage(images.target, gX - 20, groundY - 30, 40, 30);
            ctx.setLineDash([5, 5]); ctx.strokeStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(gX, groundY - 40); ctx.lineTo(gX, groundY); ctx.stroke(); ctx.setLineDash([]);
        }
        if (gameState !== 'input') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(startX, groundY);
            const t = simTimeRef.current;
            for (let i = 0; i <= t; i += 0.05) {
                const px = startX + (params.v0 * Math.cos(angleRad) * i) * zoom;
                const py = groundY - (params.v0 * Math.sin(angleRad) * i - 0.5 * params.g * i * i) * zoom;
                ctx.lineTo(px, py);
            }
            ctx.stroke(); ctx.setLineDash([]);
        }
        const st = simTimeRef.current;
        const px = startX + (params.v0 * Math.cos(angleRad) * st) * zoom;
        const py = groundY - (params.v0 * Math.sin(angleRad) * st - 0.5 * params.g * st * st) * zoom;
        if (images.launcher) { ctx.save(); ctx.translate(startX, groundY); ctx.drawImage(images.launcher, -10, -18, 50, 36); ctx.restore(); }
        if (images.ball) ctx.drawImage(images.ball, px - 8, py - 8, 16, 16);
    };

    return html`
        <div className="relative w-full h-screen overflow-hidden text-slate-100 font-sans">
            <canvas ref=${canvasRef} className="w-full h-full" />
            <button onClick=${onBack} className="absolute top-6 left-6 flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 rounded-full border border-slate-700 transition-all text-sm font-bold z-50 backdrop-blur-md">
                <${ArrowLeft} size=${16} /> Menu
            </button>
            <div className="absolute z-10 select-none" style=${{ top: boxState.y + 'px', left: boxState.x + 'px', width: boxState.w + 'px' }}>
                <div className="ui-panel p-3 rounded-xl shadow-2xl flex flex-col gap-3 border border-slate-700 bg-slate-900/95 backdrop-blur-md relative">
                    <div onMouseDown=${(e) => setBoxState(p => ({...p, isDragging:true, startX:e.clientX, startY:e.clientY, startBoxX:p.x, startBoxY:p.y}))} className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded-full cursor-move text-[9px] uppercase font-bold text-slate-300 border border-slate-600 transition-colors shadow-lg">Move</div>
                    <div className="grid grid-cols-4 gap-1">
                        <div className="bg-slate-950/50 p-1.5 rounded-lg border border-slate-800 text-center"><span className="text-[9px] font-semibold text-slate-500 uppercase block">v₀</span><span className="text-md font-bold text-blue-400">${params.v0}</span></div>
                        <div className="bg-slate-950/50 p-1.5 rounded-lg border border-slate-800 text-center"><span className="text-[9px] font-semibold text-slate-500 uppercase block">θ</span><span className="text-md font-bold text-purple-400">${params.theta}°</span></div>
                        <div className="bg-slate-950/50 p-1.5 rounded-lg border border-slate-800 text-center"><span className="text-[9px] font-semibold text-slate-500 uppercase block">g</span><span className="text-md font-bold text-emerald-400">${params.g}</span></div>
                        <div className="bg-slate-950/50 p-1.5 rounded-lg border border-slate-800 text-center flex flex-col items-center justify-center">
                            <input type="range" min="0.01" max="40" step="0.01" value=${zoom} onInput=${(e) => setZoom(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
                        </div>
                    </div>
                    <div className="flex gap-2 items-center">
                        <input type="number" disabled=${gameState !== 'input'} value=${prediction} onInput=${(e) => setPrediction(e.target.value)} placeholder="Predict..." className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white" />
                        ${gameState === 'input' ? html`<button onClick=${startSimulation} disabled=${!prediction} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-lg font-bold text-xs shrink-0">Launch</button>` : html`<button onClick=${generateNewChallenge} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-1.5 rounded-lg font-bold text-xs">Reset</button>`}
                    </div>
                </div>
            </div>

            ${gameState === 'result' && html`
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none z-50">
                    ${result.success ? html`
                        <div className="animate-in zoom-in duration-500">
                            <${CheckCircle2} size=${80} className="text-green-500 mx-auto mb-2 drop-shadow-2xl" />
                            <h2 className="text-6xl font-black text-white drop-shadow-lg tracking-tighter uppercase">Target Hit!</h2>
                            <p className="text-xl text-slate-200 mt-2 font-medium">Calculation complete. You're a physics master.</p>
                        </div>
                    ` : html`
                        <div className="animate-in shake duration-500">
                            <${XCircle} size=${80} className="text-red-500 mx-auto mb-2 drop-shadow-2xl" />
                            <h2 className="text-6xl font-black text-white drop-shadow-lg tracking-tighter uppercase">Missed!</h2>
                            <p className="text-xl text-slate-200 mt-2">The projectile landed elsewhere.</p>
                            <div className="bg-slate-900/80 backdrop-blur-md p-3 rounded-2xl mt-4 border border-slate-700 font-bold text-sm">Actual Range: ${result.actual.toFixed(2)} m</div>
                        </div>
                    `}
                    <button onClick=${generateNewChallenge} className="mt-8 bg-white text-slate-950 hover:bg-slate-200 px-8 py-3 rounded-2xl font-black text-lg pointer-events-auto transition-all shadow-2xl">NEW CHALLENGE</button>
                </div>
            `}
        </div>
    `;
};

// --- FORCE & HEIGHT CHALLENGE COMPONENT (React + Canvas) ---
const ForceHeightGame = ({ onBack }) => {
    const GRAVITY = 10;
    const BARREL_D = 10; // launch distance in metres
    const MAX_ROUNDS = 5;

    const canvasRef = useRef(null);
    const requestRef = useRef();

    const [gameState, setGameState] = useState('input'); // 'input' | 'flying' | 'result' | 'final'
    const [forceVal, setForceVal] = useState(300);
    const [massVal, setMassVal] = useState(5);
    const [predictVal, setPredictVal] = useState(0);
    const [score, setScore] = useState(0);
    const [round, setRound] = useState(1);
    const [result, setResult] = useState(null);

    // Simulation refs (mutable for animation loop)
    const simRef = useRef({ ballY: 0, ballX: 0, vy: 0, vx: 0, time: 0, peakY: 0, trail: [], startY: 0, launched: false });

    // Keep refs in sync for animation loop closure safety
    const forceRef = useRef(forceVal);
    const massRef = useRef(massVal);
    const predictRef = useRef(predictVal);
    forceRef.current = forceVal;
    massRef.current = massVal;
    predictRef.current = predictVal;

    // Compute actual height from physics
    const computeHeight = (f, m) => {
        const a = f / m;
        const v = Math.sqrt(2 * a * BARREL_D);
        return (v * v) / (2 * GRAVITY);
    };

    const actualHeight = useMemo(() => computeHeight(forceVal, massVal), [forceVal, massVal]);
    const actualHeightRef = useRef(actualHeight);
    actualHeightRef.current = actualHeight;

    const doLaunch = () => {
        const a = forceVal / massVal;
        const v = Math.sqrt(2 * a * BARREL_D);
        simRef.current = {
            ballY: 0,
            ballX: 0,
            vy: -v, // upward
            vx: 0.5, // tiny drift
            time: 0,
            peakY: 0,
            trail: [],
            startY: 0,
            launched: true,
            peaked: false
        };
        setGameState('flying');
        setResult(null);
    };

    const handleResult = () => {
        const fv = forceRef.current;
        const mv = massRef.current;
        const pv = predictRef.current;
        const ah = actualHeightRef.current;
        const actual = Math.round(ah);
        const diff = Math.abs(pv - actual);
        let pts = 0, feedback = '';
        if (diff === 0) { pts = 100; feedback = 'PERFECT! Exact match!'; }
        else if (diff <= 2) { pts = 80; feedback = `Only ${diff}m off — great physics!`; }
        else if (diff <= 5) { pts = 60; feedback = `${diff}m off — solid reasoning.`; }
        else if (diff <= 10) { pts = 40; feedback = `${diff}m off — check your calc.`; }
        else { pts = 10; feedback = `${diff}m off — try the formula!`; }
        const a = (fv / mv).toFixed(1);
        const v = Math.sqrt(2 * (fv / mv) * BARREL_D).toFixed(1);
        const h = (parseFloat(v) ** 2 / (2 * GRAVITY)).toFixed(1);
        setResult({ actual, diff, pts, feedback, a, v, h });
        setScore(prev => prev + pts);
        setGameState('result');
    };

    const nextRound = () => {
        if (round >= MAX_ROUNDS) { setGameState('final'); return; }
        setRound(r => r + 1);
        setForceVal(80 + Math.floor(Math.random() * 620));
        setMassVal(1 + Math.floor(Math.random() * 18));
        setPredictVal(0);
        setResult(null);
        simRef.current = { ballY: 0, ballX: 0, vy: 0, vx: 0, time: 0, peakY: 0, trail: [], startY: 0, launched: false };
        setGameState('input');
    };

    const restart = () => {
        setScore(0);
        setRound(1);
        setForceVal(300);
        setMassVal(5);
        setPredictVal(0);
        setResult(null);
        simRef.current = { ballY: 0, ballX: 0, vy: 0, vx: 0, time: 0, peakY: 0, trail: [], startY: 0, launched: false };
        setGameState('input');
    };

    // Canvas animation
    useEffect(() => {
        let lastTime = null;
        const animate = (time) => {
            if (!canvasRef.current) { requestRef.current = requestAnimationFrame(animate); return; }
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            const w = canvas.width = canvas.offsetWidth * (window.devicePixelRatio || 1);
            const h = canvas.height = canvas.offsetHeight * (window.devicePixelRatio || 1);
            ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
            const cw = canvas.offsetWidth;
            const ch = canvas.offsetHeight;

            const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
            lastTime = time;

            // Scene layout
            const groundY = ch - 60;
            const launcherX = cw * 0.18;
            const pxPerMeter = Math.min((ch - 140) / Math.max(actualHeight * 1.3, 30), 8);

            // --- Background ---
            const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
            skyGrad.addColorStop(0, '#0b1628');
            skyGrad.addColorStop(0.5, '#0f2744');
            skyGrad.addColorStop(1, '#162d50');
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, cw, ch);

            // Stars
            const starSeed = 42;
            for (let i = 0; i < 80; i++) {
                const sx = ((i * 7919 + starSeed) % 10007) / 10007 * cw;
                const sy = ((i * 6271 + starSeed) % 10007) / 10007 * (ch * 0.6);
                const sr = ((i * 3571) % 7) / 7 * 1.5 + 0.3;
                const sa = 0.3 + ((i * 4271) % 10) / 10 * 0.5;
                ctx.beginPath();
                ctx.arc(sx, sy, sr, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(200,220,255,${sa})`;
                ctx.fill();
            }

            // Grid
            ctx.strokeStyle = 'rgba(91, 200, 245, 0.06)';
            ctx.lineWidth = 1;
            for (let x = 0; x < cw; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, groundY); ctx.stroke(); }
            for (let y = 0; y < groundY; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }

            // Ground
            const groundGrad = ctx.createLinearGradient(0, groundY, 0, ch);
            groundGrad.addColorStop(0, '#1a4a2e');
            groundGrad.addColorStop(1, '#0d2a18');
            ctx.fillStyle = groundGrad;
            ctx.fillRect(0, groundY, cw, ch - groundY);
            ctx.strokeStyle = '#4caf50';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(cw, groundY); ctx.stroke();
            // Grass detail
            ctx.strokeStyle = 'rgba(76, 175, 80, 0.3)';
            for (let gx = 0; gx < cw; gx += 12) {
                const gh = 4 + ((gx * 31) % 8);
                ctx.beginPath(); ctx.moveTo(gx, groundY); ctx.lineTo(gx + 3, groundY - gh); ctx.stroke();
            }

            // Height ruler
            ctx.strokeStyle = 'rgba(91, 200, 245, 0.25)';
            ctx.lineWidth = 1;
            const rulerX = launcherX - 40;
            ctx.beginPath(); ctx.moveTo(rulerX, groundY); ctx.lineTo(rulerX, 30); ctx.stroke();
            const maxRulerM = Math.ceil((groundY - 30) / pxPerMeter / 10) * 10;
            for (let m = 0; m <= maxRulerM; m += 5) {
                const ry = groundY - m * pxPerMeter;
                if (ry < 20) break;
                const isMajor = m % 10 === 0;
                ctx.strokeStyle = isMajor ? 'rgba(91,200,245,0.4)' : 'rgba(91,200,245,0.15)';
                ctx.beginPath(); ctx.moveTo(rulerX - (isMajor ? 8 : 4), ry); ctx.lineTo(rulerX, ry); ctx.stroke();
                if (isMajor) {
                    ctx.fillStyle = 'rgba(91,200,245,0.5)';
                    ctx.font = '10px Inter';
                    ctx.textAlign = 'right';
                    ctx.fillText(`${m}m`, rulerX - 12, ry + 3);
                }
            }

            // Launcher
            const lBaseW = 44, lBaseH = 50;
            const lBarrelW = 18, lBarrelH = 55;
            // Base
            const baseGrad = ctx.createLinearGradient(launcherX - lBaseW/2, groundY - lBaseH, launcherX + lBaseW/2, groundY);
            baseGrad.addColorStop(0, '#607d8b');
            baseGrad.addColorStop(1, '#455a64');
            ctx.fillStyle = baseGrad;
            ctx.beginPath();
            ctx.roundRect(launcherX - lBaseW/2, groundY - lBaseH, lBaseW, lBaseH, [6, 6, 0, 0]);
            ctx.fill();
            ctx.strokeStyle = '#78909c';
            ctx.lineWidth = 1;
            ctx.stroke();
            // Barrel
            const barrelGrad = ctx.createLinearGradient(launcherX - lBarrelW/2, 0, launcherX + lBarrelW/2, 0);
            barrelGrad.addColorStop(0, '#90a4ae');
            barrelGrad.addColorStop(0.5, '#b0bec5');
            barrelGrad.addColorStop(1, '#78909c');
            ctx.fillStyle = barrelGrad;
            ctx.beginPath();
            ctx.roundRect(launcherX - lBarrelW/2, groundY - lBaseH - lBarrelH, lBarrelW, lBarrelH, [4, 4, 0, 0]);
            ctx.fill();
            ctx.strokeStyle = '#546e7a';
            ctx.stroke();
            // Barrel opening glow
            ctx.fillStyle = 'rgba(245, 166, 35, 0.3)';
            ctx.beginPath();
            ctx.ellipse(launcherX, groundY - lBaseH - lBarrelH, lBarrelW/2 + 2, 4, 0, 0, Math.PI * 2);
            ctx.fill();

            const ballStartY = groundY - lBaseH - lBarrelH - 12;

            // Simulation update
            const sim = simRef.current;
            if (gameState === 'flying' && sim.launched) {
                sim.vy += GRAVITY * dt;
                sim.ballY += sim.vy * dt;
                sim.ballX += sim.vx * dt;
                sim.time += dt;
                sim.trail.push({ x: launcherX + sim.ballX * pxPerMeter, y: ballStartY + sim.ballY * pxPerMeter });
                if (sim.trail.length > 200) sim.trail.shift();
                // Detect peak
                if (sim.vy >= 0 && !sim.peaked) {
                    sim.peaked = true;
                    sim.peakY = sim.ballY;
                    // Delay result slightly for visual
                    setTimeout(() => handleResult(), 400);
                }
            }

            // Draw trail
            if (sim.trail.length > 1) {
                for (let i = 1; i < sim.trail.length; i++) {
                    const alpha = i / sim.trail.length;
                    ctx.strokeStyle = `rgba(245, 166, 35, ${alpha * 0.7})`;
                    ctx.lineWidth = 2.5 * alpha;
                    ctx.beginPath();
                    ctx.moveTo(sim.trail[i-1].x, sim.trail[i-1].y);
                    ctx.lineTo(sim.trail[i].x, sim.trail[i].y);
                    ctx.stroke();
                }
            }

            // Draw ball
            if (gameState === 'flying' || gameState === 'result') {
                const bx = launcherX + sim.ballX * pxPerMeter;
                const by = ballStartY + sim.ballY * pxPerMeter;
                // Glow
                const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 18);
                glow.addColorStop(0, 'rgba(245,166,35,0.6)');
                glow.addColorStop(1, 'rgba(245,166,35,0)');
                ctx.fillStyle = glow;
                ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
                // Ball
                const ballGrad = ctx.createRadialGradient(bx - 3, by - 3, 1, bx, by, 10);
                ballGrad.addColorStop(0, '#ffd54f');
                ballGrad.addColorStop(0.7, '#f5a623');
                ballGrad.addColorStop(1, '#e65100');
                ctx.fillStyle = ballGrad;
                ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // Peak line
            if (gameState === 'result' && result) {
                const peakScreenY = ballStartY + sim.peakY * pxPerMeter;
                ctx.setLineDash([6, 4]);
                ctx.strokeStyle = 'rgba(245, 166, 35, 0.6)';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(rulerX, peakScreenY); ctx.lineTo(cw * 0.55, peakScreenY); ctx.stroke();
                ctx.setLineDash([]);
                // Peak label
                ctx.fillStyle = '#0d1b2a';
                ctx.beginPath();
                ctx.roundRect(rulerX + 20, peakScreenY - 14, 90, 20, 4);
                ctx.fill();
                ctx.fillStyle = '#f5a623';
                ctx.font = 'bold 12px Inter';
                ctx.textAlign = 'left';
                ctx.fillText(`Peak: ${result.actual}m`, rulerX + 26, peakScreenY + 1);
            }

            // Formula bar at bottom
            ctx.fillStyle = 'rgba(13, 27, 42, 0.7)';
            ctx.fillRect(0, ch - 28, cw, 28);
            ctx.fillStyle = 'rgba(91, 200, 245, 0.35)';
            ctx.font = '11px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText('F = ma   |   a = F/m   |   v = √(2ad)   |   h = v² / (2g)', cw / 2, ch - 10);

            requestRef.current = requestAnimationFrame(animate);
        };
        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current);
    }, [gameState, forceVal, massVal, actualHeight, result]);

    // Physics hint
    const hintA = (forceVal / massVal).toFixed(1);
    const hintV = Math.sqrt(2 * (forceVal / massVal) * BARREL_D).toFixed(1);
    const hintH = (parseFloat(hintV) ** 2 / (2 * GRAVITY)).toFixed(0);

    return html`
        <div className="relative w-full h-screen overflow-hidden text-slate-100 font-sans">
            <canvas ref=${canvasRef} className="absolute inset-0 w-full h-full" style=${{ display: 'block' }} />
            
            <!-- Back button -->
            <button onClick=${onBack} className="absolute top-6 left-6 flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 rounded-full border border-slate-700 transition-all text-sm font-bold z-50 backdrop-blur-md">
                <${ArrowLeft} size=${16} /> Menu
            </button>

            <!-- Side Panel -->
            <div className="absolute top-4 right-4 bottom-4 w-[260px] z-40 flex flex-col">
                <div className="flex-1 bg-slate-950/90 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                    
                    <!-- Header -->
                    <div className="p-5 pb-3 text-center border-b border-slate-800/80">
                        <h2 className="text-[15px] font-black text-sky-400 tracking-[3px] uppercase">Force & Height</h2>
                        <p className="text-[10px] text-slate-500 tracking-[4px] uppercase mt-0.5">Challenge</p>
                    </div>

                    <!-- Score Bar -->
                    <div className="flex items-center justify-between px-5 py-3 bg-slate-900/50">
                        <span className="text-xs text-slate-400">Round <span className="text-white font-bold">${round}</span>/${MAX_ROUNDS}</span>
                        <span className="text-xs font-bold text-amber-400">★ ${score}</span>
                    </div>

                    <!-- Controls -->
                    <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                        
                        <!-- Force -->
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Force</span>
                                <span className="text-sm font-bold text-amber-400 font-mono">${forceVal} N</span>
                            </div>
                            <input 
                                type="range" min="50" max="800" step="1" 
                                value=${forceVal} 
                                disabled=${gameState !== 'input'}
                                onInput=${(e) => setForceVal(parseInt(e.target.value))}
                                className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-sky-500 disabled:opacity-50"
                            />
                            <div className="flex justify-between mt-1">
                                <span className="text-[9px] text-slate-600">50 N</span>
                                <span className="text-[9px] text-slate-600">800 N</span>
                            </div>
                        </div>

                        <!-- Mass -->
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Mass</span>
                                <span className="text-sm font-bold text-amber-400 font-mono">${massVal} kg</span>
                            </div>
                            <input 
                                type="range" min="1" max="20" step="1" 
                                value=${massVal}
                                disabled=${gameState !== 'input'}
                                onInput=${(e) => setMassVal(parseInt(e.target.value))}
                                className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-sky-500 disabled:opacity-50"
                            />
                            <div className="flex justify-between mt-1">
                                <span className="text-[9px] text-slate-600">1 kg</span>
                                <span className="text-[9px] text-slate-600">20 kg</span>
                            </div>
                        </div>

                        <!-- Physics Hint -->
                        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                            <div className="text-[10px] text-emerald-400 font-mono leading-relaxed">
                                a = F/m = ${hintA} m/s²
                            </div>
                            <div className="text-[10px] text-emerald-400 font-mono leading-relaxed">
                                v = ${hintV} m/s → h ≈ ${hintH} m
                            </div>
                        </div>

                        <!-- Divider -->
                        <div className="border-t border-slate-800" />

                        <!-- Prediction -->
                        <div>
                            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block mb-1">Your Prediction</span>
                            <p className="text-[10px] text-slate-500 mb-3">How high will it go? (m)</p>
                            <div className="flex items-center gap-2">
                                <button 
                                    onClick=${() => gameState === 'input' && setPredictVal(v => Math.max(0, v - 10))}
                                    disabled=${gameState !== 'input'}
                                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-400 font-bold text-sm flex items-center justify-center transition-colors disabled:opacity-30"
                                >−10</button>
                                <button 
                                    onClick=${() => gameState === 'input' && setPredictVal(v => Math.max(0, v - 1))}
                                    disabled=${gameState !== 'input'}
                                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-400 font-bold text-lg flex items-center justify-center transition-colors disabled:opacity-30"
                                >−</button>
                                <div className="flex-1 text-center">
                                    <span className="text-2xl font-black text-white">${predictVal}</span>
                                    <span className="text-sm text-slate-400 ml-1">m</span>
                                </div>
                                <button 
                                    onClick=${() => gameState === 'input' && setPredictVal(v => Math.min(999, v + 1))}
                                    disabled=${gameState !== 'input'}
                                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-400 font-bold text-lg flex items-center justify-center transition-colors disabled:opacity-30"
                                >+</button>
                                <button 
                                    onClick=${() => gameState === 'input' && setPredictVal(v => Math.min(999, v + 10))}
                                    disabled=${gameState !== 'input'}
                                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-400 font-bold text-sm flex items-center justify-center transition-colors disabled:opacity-30"
                                >+10</button>
                            </div>
                        </div>

                        <!-- Result Feedback -->
                        ${gameState === 'result' && result && html`
                            <div className=${`rounded-xl p-4 border ${result.diff <= 5 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}>
                                <p className=${`text-sm font-bold mb-2 ${result.diff <= 5 ? 'text-emerald-400' : 'text-amber-400'}`}>${result.feedback}</p>
                                <div className="space-y-1 text-[11px]">
                                    <div className="flex justify-between"><span className="text-slate-400">Actual:</span><span className="text-white font-bold">${result.actual}m</span></div>
                                    <div className="flex justify-between"><span className="text-slate-400">Your guess:</span><span className="text-white font-bold">${predictVal}m</span></div>
                                    <div className="flex justify-between"><span className="text-slate-400">Points:</span><span className="text-amber-400 font-bold">+${result.pts}</span></div>
                                </div>
                                <div className="mt-3 pt-3 border-t border-slate-700/50 text-[10px] text-sky-300 font-mono leading-relaxed">
                                    <div>a = ${forceVal}/${massVal} = ${result.a} m/s²</div>
                                    <div>v = √(2×${result.a}×10) = ${result.v} m/s</div>
                                    <div>h = v²/2g ≈ ${result.h} m</div>
                                </div>
                            </div>
                        `}
                    </div>

                    <!-- Action Buttons -->
                    <div className="p-4 border-t border-slate-800/80 space-y-2">
                        ${gameState === 'input' && html`
                            <button 
                                onClick=${doLaunch}
                                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-black text-sm transition-all shadow-lg active:scale-95 uppercase tracking-wider"
                            >🚀 LAUNCH</button>
                        `}
                        ${gameState === 'flying' && html`
                            <div className="w-full bg-slate-800 text-slate-400 py-3 rounded-xl font-bold text-sm text-center animate-pulse uppercase tracking-wider">
                                Launching...
                            </div>
                        `}
                        ${gameState === 'result' && html`
                            <button 
                                onClick=${nextRound}
                                className="w-full bg-sky-600 hover:bg-sky-500 text-white py-3 rounded-xl font-black text-sm transition-all shadow-lg active:scale-95 uppercase tracking-wider"
                            >${round >= MAX_ROUNDS ? '🏆 SEE FINAL SCORE' : '→ NEXT ROUND'}</button>
                        `}
                    </div>
                </div>
            </div>

            <!-- Final Score Overlay -->
            ${gameState === 'final' && html`
                <div className="absolute inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50">
                    <div className="bg-slate-900/95 border border-slate-700 p-10 rounded-[2.5rem] shadow-2xl text-center max-w-lg w-full mx-6">
                        <div className="text-6xl mb-4">${score >= 400 ? '🏆' : score >= 250 ? '🎯' : '📚'}</div>
                        <h2 className="text-4xl font-black text-white uppercase tracking-tight mb-2">Game Over</h2>
                        <p className="text-2xl font-bold text-amber-400 mb-1">Score: ${score} / ${MAX_ROUNDS * 100}</p>
                        <p className="text-lg text-emerald-400 mb-6 font-medium">
                            ${score >= 400 ? 'Physics Master!' : score >= 250 ? 'Good Scientist!' : 'Keep Practicing!'}
                        </p>
                        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 mb-8">
                            <p className="text-xs text-slate-500 mb-1">Key formula used:</p>
                            <p className="text-sm text-sky-400 font-mono">h = v² / (2g)   where   v = √(2 × F/m × d)</p>
                        </div>
                        <button onClick=${restart} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-xl font-black text-lg transition-all shadow-lg active:scale-95 uppercase tracking-wider">
                            PLAY AGAIN
                        </button>
                    </div>
                </div>
            `}
        </div>
    `;
};

// --- MENU SYSTEM ---
const PhysicsMenu = ({ onSelectGame }) => {
    const sections = [
        { title: 'Kinematics', icon: LayoutGrid, color: 'text-blue-400', games: [{ id: 'johnny-energy', name: 'Johnny Energy', type: 'Normal' }, { id: 'projectile-lab', name: '*Projectile Motion*', type: 'Challenge' }] },
        { title: 'Dynamics', icon: Atom, color: 'text-purple-400', games: [{ id: 'd1', name: 'Supercar Drag Race', type: 'Normal' }, { id: 'd2', name: 'Force & Height', type: 'Challenge' }] },
        { title: 'Energy', icon: Zap, color: 'text-yellow-400', games: [{ id: 'e1', name: 'Pendulum Energy', type: 'Normal' }, { id: 'e2', name: '*Roller Coaster*', type: 'Challenge' }] },
        { title: 'Momentum', icon: Target, color: 'text-red-400', games: [{ id: 'm1', name: 'Bumper Cars', type: 'Normal' }, { id: 'm2', name: '*Perfect Collisions*', type: 'Challenge' }] },
        { title: 'Rotation', icon: RotateCcw, color: 'text-cyan-400', games: [{ id: 'r1', name: 'Torque Balance', type: 'Normal' }, { id: 'r2', name: '*Spinning Tops*', type: 'Challenge' }] },
        { title: 'Gravitational Fields', icon: FastForward, color: 'text-emerald-400', games: [{ id: 'g1', name: 'Orbit Sim', type: 'Normal' }, { id: 'g2', name: '*Escape Velocity*', type: 'Challenge' }] }
    ];

    return html`
        <div className="w-full min-h-screen bg-[#0f172a] text-slate-100 p-8 font-sans bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] overflow-y-auto">
            <header className="max-w-6xl mx-auto mb-12 flex items-center justify-between">
                <div>
                    <h1 className="text-5xl font-black tracking-tighter text-white flex items-center gap-3">
                        <${GraduationCap} className="w-12 h-12 text-blue-500" />
                        LEVEL UP PHYSICS
                    </h1>
                    <p className="text-slate-400 text-lg mt-2 font-medium">Master the laws of the universe through interactive challenges.</p>
                </div>
                <div className="bg-slate-800/50 px-6 py-3 rounded-2xl border border-slate-700">
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Progress</span>
                    <span className="text-xl font-black text-blue-400">0/12</span>
                </div>
            </header>

            <main className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                ${sections.map(section => html`
                    <div key=${section.title} className="bg-slate-900/60 backdrop-blur-xl rounded-3xl p-6 border border-slate-800 shadow-2xl hover:border-slate-700 transition-all">
                        <div className="flex items-center gap-4 mb-6">
                            <div className=${`p-3 rounded-2xl bg-slate-800 shadow-inner ${section.color}`}>
                                <${section.icon} size=${28} />
                            </div>
                            <h2 className="text-2xl font-bold tracking-tight">${section.title}</h2>
                        </div>
                        <div className="space-y-3">
                            ${section.games.map(game => html`
                                <button 
                                    onClick=${() => onSelectGame(game.id)}
                                    className=${`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${
                                        ['johnny-energy', 'projectile-lab', 'd1', 'd2'].includes(game.id) 
                                        ? 'bg-slate-800/40 border-slate-700 hover:bg-slate-700/50 hover:scale-[1.02]' 
                                        : 'bg-slate-900/20 border-slate-800/50 opacity-50 cursor-not-allowed'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className=${`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                                            game.type === 'Challenge' ? 'bg-amber-500/20 text-amber-500' : 'bg-blue-500/20 text-blue-500'
                                        }`}>
                                            ${game.type === 'Challenge' ? html`<${Trophy} size=${14} />` : 'N'}
                                        </div>
                                        <span className=${`font-semibold ${game.name.startsWith('*') ? 'italic text-slate-300' : 'text-slate-200'}`}>
                                            ${game.name.replace(/\*/g, '')}
                                        </span>
                                    </div>
                                    <${ChevronRight} size=${18} className="text-slate-600" />
                                </button>
                            `)}
                        </div>
                    </div>
                `)}
            </main>
        </div>
    `;
};

const App = () => {
    const [view, setView] = useState('menu');
    return html`
        <div className="w-full h-full">
            ${view === 'menu' && html`<${PhysicsMenu} onSelectGame=${setView} />`}
            ${view === 'johnny-energy' && html`<${JohnnyEnergyGame} onBack=${() => setView('menu')} />`}
            ${view === 'projectile-lab' && html`<${ProjectileLabGame} onBack=${() => setView('menu')} />`}
            ${view === 'd1' && html`<${DragRaceGame} onBack=${() => setView('menu')} />`}
            ${view === 'd2' && html`<${ForceHeightGame} onBack=${() => setView('menu')} />`}
        </div>
    `;
};

const container = document.getElementById('root');
if (container) {
    const root = createRoot(container);
    root.render(React.createElement(App));
}
