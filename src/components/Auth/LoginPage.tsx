import { useEffect, useState, type FormEvent } from 'react';
import * as faceapi from 'face-api.js';
import type { User } from '../../types';

interface LoginPageProps {
  setUser: (user: User) => void;
  setPage: (page: 'dashboard' | 'calendar') => void;
}

export function LoginPage({ setUser, setPage }: LoginPageProps) {
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [email, setEmail] = useState('demo@financeflow.app');
  const [password, setPassword] = useState('demo');
  const [status, setStatus] = useState('Verificando acesso automático...');

  useEffect(() => {
    const checkExistingToken = async () => {
      const token = localStorage.getItem('authToken');
      if (token) {
        try {
          const response = await fetch('/api/auth/verify-token', { headers: { Authorization: `Bearer ${token}` } });
          if (response.ok) {
            const userData = await response.json();
            setUser(userData.user);
            setPage('dashboard');
            return;
          }
        } catch {
          console.log('Token inválido');
        }
      }
      await attemptAutomaticFacialLogin();
    };

    let disposed = false;
    let cleanup: (() => void) | undefined;

    async function attemptAutomaticFacialLogin() {
      try {
        setStatus('Tentando reconhecimento facial automático...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
        });

        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
          faceapi.nets.faceDescriptorNet.loadFromUri('/models'),
          faceapi.nets.faceExpressionNet.loadFromUri('/models')
        ]);

        const videoElement = document.createElement('video');
        videoElement.muted = true;
        videoElement.playsInline = true;
        videoElement.srcObject = stream;
        await videoElement.play();

        let attempts = 0;
        const maxAttempts = 100;
        const stop = () => {
          stream.getTracks().forEach((track) => track.stop());
          videoElement.pause();
        };
        cleanup = stop;

        const detectionInterval = window.setInterval(async () => {
          attempts += 1;
          if (disposed) {
            window.clearInterval(detectionInterval);
            stop();
            return;
          }
          try {
            const detections = await faceapi
              .detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions())
              .withFaceLandmarks()
              .withFaceDescriptors()
              .withFaceExpressions();

            if (detections.length > 0) {
              const faceDescriptor = detections[0].descriptor;
              const response = await fetch('/api/auth/verify-face-automatic', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ faceDescriptor: Array.from(faceDescriptor) })
              });
              const data = await response.json();
              if (data.match && data.similarity > 0.95) {
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('userEmail', data.user.email);
                window.clearInterval(detectionInterval);
                stop();
                setUser(data.user);
                setPage('dashboard');
              }
            }
          } catch {
            console.log('Erro na detecção');
          }
          if (attempts >= maxAttempts) {
            window.clearInterval(detectionInterval);
            stop();
            setStatus('Use email e senha para continuar.');
            setShowLoginForm(true);
          }
        }, 100);
      } catch {
        setStatus('Câmera indisponível. Use email e senha para continuar.');
        setShowLoginForm(true);
      }
    }

    checkExistingToken().catch(() => setShowLoginForm(true));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [setPage, setUser]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    localStorage.setItem('authToken', data.token);
    localStorage.setItem('userEmail', data.user.email);
    setUser(data.user);
    setPage('dashboard');
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="w-full max-w-md glass-modal glass-appear p-8 text-center">
        <h1 className="text-4xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">FinanceFlow</h1>
        <p className="mt-3 text-gray-700 dark:text-gray-300">{status}</p>
        {showLoginForm && (
          <form onSubmit={handleLogin} className="mt-8 space-y-4 text-left">
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Email
              <input value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-white/40 bg-white/30 px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500 dark:bg-slate-800/30" />
            </label>
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Senha
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-white/40 bg-white/30 px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500 dark:bg-slate-800/30" />
            </label>
            <button className="w-full rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 py-3 font-bold text-white shadow-lg">Entrar</button>
          </form>
        )}
      </section>
    </main>
  );
}
