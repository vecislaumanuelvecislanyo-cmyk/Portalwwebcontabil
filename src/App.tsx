import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  onSnapshot, 
  collection, 
  query, 
  where,
  addDoc,
  deleteDoc,
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, UserRole } from './types';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  GraduationCap, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight,
  User as UserIcon,
  Briefcase,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Plus,
  Upload,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

// --- Components ---

// --- Auth Modal ---

const AuthModal = ({ isOpen, onClose, initialMode = 'login' }: { isOpen: boolean, onClose: () => void, initialMode?: 'login' | 'register' }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nif, setNif] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validatePassword = (pass: string) => {
    const hasNumber = /\d/.test(pass);
    const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(pass);
    return pass.length >= 8 && hasNumber && hasSymbol;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const virtualEmail = `${nif.trim().toLowerCase()}@portalcontabil.local`;

    try {
      if (mode === 'register') {
        if (!validatePassword(password)) {
          throw new Error('A senha deve ter pelo menos 8 caracteres, um número e um símbolo.');
        }
        if (password !== confirmPassword) {
          throw new Error('As senhas não coincidem.');
        }
        if (!nif || !company || !phone) {
          throw new Error('BI/NIF, Empresa e Telefone são obrigatórios.');
        }

        // Check if NIF is already in use
        const nifQuery = query(collection(db, 'users'), where('nif', '==', nif));
        const nifSnap = await getDocs(nifQuery);
        if (!nifSnap.empty) {
          throw new Error('Este BI/NIF já está registado.');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, virtualEmail, password);
        const user = userCredential.user;

        const profile: UserProfile = {
          uid: user.uid,
          email: virtualEmail,
          displayName: displayName || nif,
          role: 'client',
          nif,
          company,
          phone,
          address,
          city,
          createdAt: serverTimestamp()
        };

        await setDoc(doc(db, 'users', user.uid), profile);
      } else if (mode === 'login') {
        await signInWithEmailAndPassword(auth, virtualEmail, password);
      } else if (mode === 'forgot') {
        // Since there's no real email, we inform the user to contact admin
        alert('Para recuperar a sua senha, por favor contacte o administrador do portal com o seu BI/NIF.');
        setMode('login');
      }
      onClose();
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        setError('BI/NIF não encontrado.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Senha incorreta.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414] bg-opacity-80 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white border border-[#141414] p-8 w-full max-w-md shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-8">
          <h2 className="font-serif italic text-2xl">
            {mode === 'login' ? 'Entrar' : mode === 'register' ? 'Criar Conta' : 'Recuperar Senha'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-[#F5F5F3] transition-all">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-600 text-red-600 font-mono text-[10px] uppercase tracking-widest">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">BI/NIF</label>
            <input 
              type="text" 
              required 
              value={nif}
              onChange={(e) => setNif(e.target.value)}
              className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
              placeholder="Introduza o seu BI ou NIF"
            />
          </div>

          {mode !== 'forgot' && (
            <div className="space-y-1">
              <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">Senha</label>
              <input 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
              />
              {mode === 'register' && (
                <p className="text-[8px] font-mono opacity-40 uppercase tracking-widest">8+ chars, número e símbolo</p>
              )}
            </div>
          )}

          {mode === 'register' && (
            <>
              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">Confirmar Senha</label>
                <input 
                  type="password" 
                  required 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">Empresa *</label>
                  <input 
                    type="text" 
                    required 
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">Telefone *</label>
                  <input 
                    type="tel" 
                    required 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">Morada</label>
                  <input 
                    type="text" 
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-widest opacity-50">Cidade</label>
                  <input 
                    type="text" 
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-3 border border-[#141414] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#141414]"
                  />
                </div>
              </div>
            </>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-[#141414] text-white py-4 font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all disabled:opacity-50"
          >
            {loading ? 'Processando...' : mode === 'login' ? 'Entrar' : mode === 'register' ? 'Criar Conta' : 'Recuperar Senha'}
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-[#141414] border-opacity-10 space-y-2 text-center">
          {mode === 'login' ? (
            <>
              <button onClick={() => setMode('register')} className="block w-full font-mono text-[10px] uppercase tracking-widest opacity-50 hover:opacity-100 transition-all">Não tem conta? Criar Conta Grátis</button>
              <button onClick={() => setMode('forgot')} className="block w-full font-mono text-[10px] uppercase tracking-widest opacity-50 hover:opacity-100 transition-all">Esqueceu a senha?</button>
            </>
          ) : (
            <button onClick={() => setMode('login')} className="block w-full font-mono text-[10px] uppercase tracking-widest opacity-50 hover:opacity-100 transition-all">Já tem conta? Entrar</button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// --- Payroll Modal ---

const PayrollModal = ({ isOpen, onClose, payroll, employeeName }: { isOpen: boolean, onClose: () => void, payroll: any, employeeName: string }) => {
  if (!isOpen || !payroll) return null;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val).replace('AOA', 'kz');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414] bg-opacity-80 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white border border-[#141414] p-8 w-full max-w-2xl shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-8 border-b border-[#141414] pb-4">
          <div>
            <h2 className="font-serif italic text-2xl">Folha de Pagamento</h2>
            <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">{employeeName} • {payroll.month}/{payroll.year}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-[#F5F5F3] transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Additions */}
          <div className="space-y-6">
            <h3 className="font-mono text-[10px] uppercase tracking-widest font-bold border-b border-[#141414] border-opacity-10 pb-2">Vencimentos / Adicionais</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Salário Base</span>
                <span className="font-mono text-xs">{formatCurrency(payroll.baseSalary)}</span>
              </div>
              {payroll.overtime > 0 && (
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Horas Extras</span>
                  <span className="font-mono text-xs">{formatCurrency(payroll.overtime)}</span>
                </div>
              )}
              {payroll.bonus > 0 && (
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Bónus / Prémios</span>
                  <span className="font-mono text-xs">{formatCurrency(payroll.bonus)}</span>
                </div>
              )}
              {payroll.mealAllowance > 0 && (
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Subsídio de Alimentação</span>
                  <span className="font-mono text-xs">{formatCurrency(payroll.mealAllowance)}</span>
                </div>
              )}
              {payroll.transportAllowance > 0 && (
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Subsídio de Transporte</span>
                  <span className="font-mono text-xs">{formatCurrency(payroll.transportAllowance)}</span>
                </div>
              )}
              <div className="pt-4 border-t border-[#141414] border-opacity-10 flex justify-between items-center font-bold">
                <span className="font-mono text-[10px] uppercase tracking-widest">Total Bruto</span>
                <span className="font-mono text-xs">{formatCurrency(payroll.grossSalary)}</span>
              </div>
            </div>
          </div>

          {/* Deductions */}
          <div className="space-y-6">
            <h3 className="font-mono text-[10px] uppercase tracking-widest font-bold border-b border-[#141414] border-opacity-10 pb-2 text-red-600">Descontos / Retenções</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Segurança Social (INSS)</span>
                <span className="font-mono text-xs text-red-600">-{formatCurrency(payroll.socialSecurity)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Imposto sobre Rendimento (IRT)</span>
                <span className="font-mono text-xs text-red-600">-{formatCurrency(payroll.incomeTax)}</span>
              </div>
              {payroll.otherDeductions > 0 && (
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">Outros Descontos</span>
                  <span className="font-mono text-xs text-red-600">-{formatCurrency(payroll.otherDeductions)}</span>
                </div>
              )}
              <div className="pt-4 border-t border-[#141414] border-opacity-10 flex justify-between items-center font-bold">
                <span className="font-mono text-[10px] uppercase tracking-widest">Total Descontos</span>
                <span className="font-mono text-xs text-red-600">-{formatCurrency(payroll.totalDeductions)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 p-6 bg-[#F5F5F3] border border-[#141414] flex justify-between items-center">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">Valor Líquido a Receber</p>
            <p className="font-serif italic text-4xl">{formatCurrency(payroll.netSalary)}</p>
          </div>
          <button className="px-8 py-4 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all flex items-center gap-2">
            <FileText size={14} />
            Imprimir Recibo
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// --- Landing Page ---

const LandingPage = ({ onAuth }: { onAuth: (mode: 'login' | 'register') => void }) => {
  return (
    <div className="min-h-screen bg-[#E4E3E0]">
      <nav className="p-8 flex justify-between items-center border-b border-[#141414]">
        <div className="flex items-center gap-2">
          <h1 className="font-serif italic text-2xl">Portal Contábil</h1>
        </div>
        <div className="flex gap-4">
          <button onClick={() => onAuth('login')} className="px-6 py-2 font-mono text-[10px] uppercase tracking-widest border border-[#141414] hover:bg-[#141414] hover:text-white transition-all">Entrar</button>
          <button onClick={() => onAuth('register')} className="px-6 py-2 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all">Criar Conta Grátis</button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-8 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
          <div>
            <h2 className="font-serif italic text-7xl leading-tight mb-8">Gestão Contábil Digital para o seu Negócio.</h2>
            <p className="font-mono text-sm uppercase tracking-widest opacity-60 mb-12 max-w-md">Automatize processos, gerencie sua folha de pagamento e acesse relatórios em tempo real.</p>
            <div className="flex gap-6">
              <button onClick={() => onAuth('register')} className="px-12 py-6 bg-[#141414] text-white font-mono text-xs uppercase tracking-widest hover:bg-opacity-90 transition-all shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]">Começar Agora</button>
              <button className="px-12 py-6 border border-[#141414] font-mono text-xs uppercase tracking-widest hover:bg-[#141414] hover:text-white transition-all">Ver Planos</button>
            </div>
          </div>
          <div className="bg-white border border-[#141414] p-12 shadow-[16px_16px_0px_0px_rgba(20,20,20,1)]">
            <div className="space-y-8">
              {[
                { title: 'Upload Seguro', desc: 'Envie seus documentos para a cloud com total segurança.' },
                { title: 'RH Integrado', desc: 'Gestão completa de funcionários e folha de pagamento.' },
                { title: 'Cursos Online', desc: 'Aperfeiçoe seus conhecimentos com nossos especialistas.' }
              ].map((feature, i) => (
                <div key={i} className="flex gap-6">
                  <div className="w-12 h-12 bg-[#F5F5F3] border border-[#141414] flex items-center justify-center font-serif italic text-xl">{i + 1}</div>
                  <div>
                    <h3 className="font-serif italic text-xl mb-1">{feature.title}</h3>
                    <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

const LoadingScreen = () => (
  <div className="fixed inset-0 bg-[#E4E3E0] flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-[#141414] border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
      <p className="font-mono text-sm uppercase tracking-widest opacity-50">Carregando Portal...</p>
    </div>
  </div>
);

// --- Admin Panel ---

const AdminPanel = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      const usersSnap = await getDocs(collection(db, 'users'));
      setUsers(usersSnap.docs.map(d => d.data() as UserProfile));
      
      // In a real app, we'd fetch all documents across all clients
      // For this demo, we'll just show the user list
      setLoading(false);
    };
    fetchAdminData();
  }, []);

  if (loading) return <div className="p-8 font-mono text-xs uppercase tracking-widest opacity-50">Carregando dados administrativos...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-12">
        <h1 className="font-serif italic text-5xl mb-2">Painel de Administração</h1>
        <p className="font-mono text-xs uppercase tracking-widest opacity-50">Gestão Global de Utilizadores e Conteúdo</p>
      </header>

      <div className="grid grid-cols-1 gap-12">
        <div className="bg-white border border-[#141414]">
          <div className="p-6 border-b border-[#141414] flex justify-between items-center">
            <h3 className="font-serif italic text-xl">Utilizadores Registados</h3>
            <span className="font-mono text-[10px] uppercase tracking-widest opacity-50">{users.length} Total</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F5F3] border-b border-[#141414]">
                  <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Nome / Empresa</th>
                  <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">E-mail</th>
                  <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">BI/NIF</th>
                  <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Função</th>
                  <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr key={i} className="border-b border-[#141414] border-opacity-10 hover:bg-[#F5F5F3] transition-all">
                    <td className="p-4">
                      <p className="font-serif italic text-sm">{u.displayName}</p>
                      <p className="font-mono text-[8px] uppercase tracking-widest opacity-50">{u.company}</p>
                    </td>
                    <td className="p-4 font-mono text-xs">{u.email}</td>
                    <td className="p-4 font-mono text-xs">{u.nif}</td>
                    <td className="p-4">
                      <span className="px-2 py-1 font-mono text-[8px] uppercase tracking-widest border border-[#141414] bg-[#F5F5F3]">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button className="font-mono text-[10px] uppercase tracking-widest underline underline-offset-4">Gerir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

const Login = () => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Check if user exists in Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        // Create new user profile with default role
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email!,
          displayName: user.displayName || '',
          role: 'client',
          nif: 'N/A',
          company: 'N/A',
          phone: 'N/A',
          createdAt: serverTimestamp()
        };
        await setDoc(doc(db, 'users', user.uid), newProfile);
      }
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#141414] p-12 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
        <div className="mb-12 text-center">
          <h1 className="font-serif italic text-4xl mb-2">Portal Contábil</h1>
          <p className="font-mono text-xs uppercase tracking-widest opacity-50">Gestão Digital & Educação</p>
        </div>
        <button 
          onClick={handleLogin}
          className="w-full flex items-center justify-center gap-3 bg-[#141414] text-white py-4 px-6 font-mono text-sm uppercase tracking-widest hover:bg-opacity-90 transition-all active:translate-y-1 active:shadow-none"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
          Entrar com Google
        </button>
        <div className="mt-12 pt-12 border-t border-[#141414] border-opacity-10 text-center">
          <p className="font-mono text-[10px] uppercase tracking-widest opacity-40">© 2026 Portal Contábil Digital</p>
        </div>
      </div>
    </div>
  );
};

const Sidebar = ({ user, role, isAdmin }: { user: any, role: UserRole, isAdmin: boolean }) => {
  const location = useLocation();
  
  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/documentos', label: 'Documentos', icon: FileText },
    { path: '/rh', label: 'Recursos Humanos', icon: Users },
    { path: '/cursos', label: 'Cursos Online', icon: GraduationCap },
  ];

  if (isAdmin) {
    navItems.push({ path: '/admin', label: 'Admin', icon: Briefcase });
  }

  return (
    <div className="w-64 bg-white border-r border-[#141414] flex flex-col h-screen sticky top-0">
      <div className="p-8 border-bottom border-[#141414]">
        <h2 className="font-serif italic text-2xl">Portal</h2>
        <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">Contábil Digital</p>
      </div>
      
      <nav className="flex-1 px-4 py-8">
        <div className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3 font-mono text-xs uppercase tracking-widest transition-all ${
                  isActive ? 'bg-[#141414] text-white' : 'hover:bg-[#F5F5F3]'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="p-4 border-t border-[#141414]">
        <div className="flex items-center gap-3 p-4 bg-[#F5F5F3] border border-[#141414] border-opacity-10 mb-4">
          <div className="w-10 h-10 bg-[#141414] flex items-center justify-center text-white font-serif italic text-xl">
            {user.displayName?.[0] || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="font-mono text-[10px] uppercase tracking-widest truncate">{user.displayName}</p>
            <p className="font-mono text-[8px] uppercase tracking-widest opacity-50 truncate">{role}</p>
          </div>
        </div>
        <button 
          onClick={() => signOut(auth)}
          className="w-full flex items-center justify-center gap-2 py-3 font-mono text-[10px] uppercase tracking-widest border border-[#141414] hover:bg-[#141414] hover:text-white transition-all"
        >
          <LogOut size={14} />
          Sair do Sistema
        </button>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const data = [
    { name: 'Jan', receita: 4000, despesa: 2400 },
    { name: 'Fev', receita: 3000, despesa: 1398 },
    { name: 'Mar', receita: 2000, despesa: 9800 },
    { name: 'Abr', receita: 2780, despesa: 3908 },
    { name: 'Mai', receita: 1890, despesa: 4800 },
    { name: 'Jun', receita: 2390, despesa: 3800 },
  ];

  const pieData = [
    { name: 'Impostos', value: 400 },
    { name: 'Salários', value: 300 },
    { name: 'Operacional', value: 300 },
    { name: 'Outros', value: 200 },
  ];

  const COLORS = ['#141414', '#4A4A4A', '#8E8E8E', '#D1D1D1'];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-12 flex justify-between items-end">
        <div>
          <h1 className="font-serif italic text-5xl mb-2">Dashboard</h1>
          <p className="font-mono text-xs uppercase tracking-widest opacity-50">Visão Geral Financeira • Março 2026</p>
        </div>
        <div className="flex gap-4">
          <button className="px-6 py-3 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all">
            Exportar PDF
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Receita Total', value: '45.230 kz', icon: TrendingUp, color: 'text-green-600' },
          { label: 'Despesas', value: '12.840 kz', icon: TrendingDown, color: 'text-red-600' },
          { label: 'Impostos a Pagar', value: '4.120 kz', icon: DollarSign, color: 'text-orange-600' },
          { label: 'Saldo Líquido', value: '28.270 kz', icon: LayoutDashboard, color: 'text-blue-600' },
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <div className="flex justify-between items-start mb-4">
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-50">{stat.label}</p>
              <stat.icon size={16} className="opacity-30" />
            </div>
            <p className="font-serif italic text-3xl">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2 bg-white border border-[#141414] p-8">
          <h3 className="font-serif italic text-xl mb-8">Fluxo de Caixa</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E3E0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontFamily: 'Courier New', fontSize: 10}}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontFamily: 'Courier New', fontSize: 10}}
                />
                <Tooltip 
                  contentStyle={{backgroundColor: '#141414', border: 'none', color: '#fff'}}
                  itemStyle={{fontFamily: 'Courier New', fontSize: 10}}
                />
                <Bar dataKey="receita" fill="#141414" />
                <Bar dataKey="despesa" fill="#D1D1D1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#141414] p-8">
          <h3 className="font-serif italic text-xl mb-8">Distribuição de Custos</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {pieData.map((item, i) => (
              <div key={i} className="flex justify-between items-center font-mono text-[10px] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2" style={{backgroundColor: COLORS[i]}}></div>
                  <span>{item.name}</span>
                </div>
                <span>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#141414] overflow-hidden">
        <div className="p-6 border-b border-[#141414] flex justify-between items-center">
          <h3 className="font-serif italic text-xl">Lançamentos Recentes</h3>
          <button className="font-mono text-[10px] uppercase tracking-widest underline underline-offset-4">Ver Todos</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F5F3] border-b border-[#141414]">
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Data</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Descrição</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Categoria</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {[
                { date: '24 Mar 2026', desc: 'Pagamento Fornecedor XYZ', cat: 'Operacional', val: '- 1.200 kz', type: 'expense' },
                { date: '23 Mar 2026', desc: 'Recebimento Cliente ABC', cat: 'Serviços', val: '+ 4.500 kz', type: 'income' },
                { date: '22 Mar 2026', desc: 'Assinatura Software Contábil', cat: 'TI', val: '- 450 kz', type: 'expense' },
                { date: '21 Mar 2026', desc: 'Consultoria Fiscal', cat: 'Serviços', val: '+ 2.000 kz', type: 'income' },
              ].map((row, i) => (
                <tr key={i} className="border-b border-[#141414] border-opacity-10 hover:bg-[#F5F5F3] transition-all cursor-pointer">
                  <td className="p-4 font-mono text-xs">{row.date}</td>
                  <td className="p-4 font-serif italic text-sm">{row.desc}</td>
                  <td className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">{row.cat}</td>
                  <td className={`p-4 font-mono text-xs text-right ${row.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {row.val}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const Documents = ({ profile }: { profile: UserProfile | null }) => {
  const [documents, setDocuments] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    
    // In this structure, we use the user's company as the clientId
    const q = query(
      collection(db, 'clients', profile.company, 'documents'),
      where('uploadedBy', '==', profile.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDocuments(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => unsubscribe();
  }, [profile]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    // 20MB Limit
    if (file.size > 20 * 1024 * 1024) {
      alert('O ficheiro excede o limite de 20MB.');
      return;
    }

    setUploading(true);
    try {
      // Simulate cloud upload - in a real app we'd use Firebase Storage
      // For now, we store metadata and a placeholder URL
      const docData = {
        name: file.name,
        type: file.type.includes('pdf') ? 'invoice' : 'receipt',
        url: 'https://placeholder.com/file.pdf', // Mock URL
        status: 'pending',
        uploadedAt: serverTimestamp(),
        uploadedBy: profile.uid,
        period: new Date().toISOString().slice(0, 7),
        size: file.size
      };

      await addDoc(collection(db, 'clients', profile.company, 'documents'), docData);
    } catch (error) {
      console.error('Erro no upload:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!profile || !window.confirm('Tem a certeza que deseja eliminar este documento?')) return;
    try {
      await deleteDoc(doc(db, 'clients', profile.company, 'documents', docId));
    } catch (error) {
      console.error('Erro ao eliminar:', error);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-12 flex justify-between items-end">
        <div>
          <h1 className="font-serif italic text-5xl mb-2">Documentos</h1>
          <p className="font-mono text-xs uppercase tracking-widest opacity-50">Gestão de Arquivos e Comprovantes • {profile?.company}</p>
        </div>
        <label className="flex items-center gap-2 px-6 py-3 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all cursor-pointer">
          <Upload size={14} />
          {uploading ? 'Enviando...' : 'Novo Upload (Max 20MB)'}
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
        </label>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
        {[
          { label: 'Pendentes', count: documents.filter(d => d.status === 'pending').length, icon: Clock, color: 'text-orange-600' },
          { label: 'Processados', count: documents.filter(d => d.status === 'processed').length, icon: CheckCircle2, color: 'text-green-600' },
          { label: 'Total', count: documents.length, icon: FileText, color: 'text-blue-600' },
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-[#141414] p-6 flex items-center justify-between shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">{stat.label}</p>
              <p className="font-serif italic text-3xl">{stat.count}</p>
            </div>
            <stat.icon size={32} className={`opacity-20 ${stat.color}`} />
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#141414]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F5F3] border-b border-[#141414]">
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Arquivo</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Tipo</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Período</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Status</th>
                <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center font-mono text-[10px] uppercase tracking-widest opacity-30">Nenhum documento encontrado</td>
                </tr>
              ) : (
                documents.map((doc, i) => (
                  <tr key={i} className="border-b border-[#141414] border-opacity-10 hover:bg-[#F5F5F3] transition-all">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <FileText size={16} className="opacity-40" />
                        <span className="font-serif italic text-sm">{doc.name}</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">{doc.type}</td>
                    <td className="p-4 font-mono text-xs">{doc.period}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 font-mono text-[8px] uppercase tracking-widest border border-[#141414] ${
                        doc.status === 'processed' ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'
                      }`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-4">
                      <button className="font-mono text-[10px] uppercase tracking-widest underline underline-offset-4">Ver</button>
                      <button 
                        onClick={() => handleDelete(doc.id)}
                        className="font-mono text-[10px] uppercase tracking-widest text-red-600 underline underline-offset-4"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const HR = () => {
  const [selectedPayroll, setSelectedPayroll] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const employees = [
    { id: '1', name: 'Ana Silva', role: 'Desenvolvedora', salary: 850000 },
    { id: '2', name: 'Carlos Oliveira', role: 'Designer', salary: 620000 },
    { id: '3', name: 'Mariana Santos', role: 'Marketing', salary: 580000 },
  ];

  const mockPayrolls: Record<string, any> = {
    '1': {
      month: 3,
      year: 2026,
      baseSalary: 850000,
      overtime: 50000,
      bonus: 25000,
      mealAllowance: 30000,
      transportAllowance: 15000,
      socialSecurity: 25500, // 3%
      incomeTax: 85000, // 10% approx
      otherDeductions: 0,
      totalAdditions: 120000,
      totalDeductions: 110500,
      grossSalary: 970000,
      netSalary: 859500,
    },
    '2': {
      month: 3,
      year: 2026,
      baseSalary: 620000,
      overtime: 0,
      bonus: 0,
      mealAllowance: 30000,
      transportAllowance: 15000,
      socialSecurity: 18600,
      incomeTax: 45000,
      otherDeductions: 5000,
      totalAdditions: 45000,
      totalDeductions: 68600,
      grossSalary: 665000,
      netSalary: 596400,
    },
    '3': {
      month: 3,
      year: 2026,
      baseSalary: 580000,
      overtime: 15000,
      bonus: 10000,
      mealAllowance: 30000,
      transportAllowance: 15000,
      socialSecurity: 17400,
      incomeTax: 38000,
      otherDeductions: 0,
      totalAdditions: 70000,
      totalDeductions: 55400,
      grossSalary: 650000,
      netSalary: 594600,
    }
  };

  const handleViewPayroll = (empId: string) => {
    setSelectedPayroll({ ...mockPayrolls[empId], employeeName: employees.find(e => e.id === empId)?.name });
    setIsModalOpen(true);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val).replace('AOA', 'kz');
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-12 flex justify-between items-end">
        <div>
          <h1 className="font-serif italic text-5xl mb-2">Recursos Humanos</h1>
          <p className="font-mono text-xs uppercase tracking-widest opacity-50">Gestão de Funcionários e Folha de Pagamento</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all">
          <Plus size={14} />
          Novo Funcionário
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white border border-[#141414]">
            <div className="p-6 border-b border-[#141414]">
              <h3 className="font-serif italic text-xl">Quadro de Funcionários</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F3] border-b border-[#141414]">
                    <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Nome</th>
                    <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Cargo</th>
                    <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">Salário Base</th>
                    <th className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id} className="border-b border-[#141414] border-opacity-10 hover:bg-[#F5F5F3] transition-all">
                      <td className="p-4 font-serif italic text-sm">{emp.name}</td>
                      <td className="p-4 font-mono text-[10px] uppercase tracking-widest opacity-50">{emp.role}</td>
                      <td className="p-4 font-mono text-xs">{formatCurrency(emp.salary)}</td>
                      <td className="p-4 text-right flex justify-end gap-4">
                        <button 
                          onClick={() => handleViewPayroll(emp.id)}
                          className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest underline underline-offset-4 hover:text-blue-600 transition-all"
                        >
                          <FileText size={12} />
                          Ver Folha
                        </button>
                        <button className="font-mono text-[10px] uppercase tracking-widest underline underline-offset-4">Editar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white border border-[#141414] p-8">
            <h3 className="font-serif italic text-xl mb-6">Resumo Mensal</h3>
            <div className="space-y-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">Total Salários Brutos</p>
                <p className="font-serif italic text-2xl">{formatCurrency(2285000)}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">Total Descontos (INSS/IRT)</p>
                <p className="font-serif italic text-2xl text-red-600">-{formatCurrency(234500)}</p>
              </div>
              <div className="pt-6 border-t border-[#141414]">
                <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">Total Líquido a Pagar</p>
                <p className="font-serif italic text-3xl">{formatCurrency(2050500)}</p>
              </div>
            </div>
            <button className="w-full mt-8 py-4 bg-[#141414] text-white font-mono text-[10px] uppercase tracking-widest hover:bg-opacity-90 transition-all">
              Gerar Folha de Março
            </button>
          </div>
        </div>
      </div>

      <PayrollModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        payroll={selectedPayroll}
        employeeName={selectedPayroll?.employeeName || ''}
      />
    </div>
  );
};

const Courses = () => {
  const courses = [
    { title: 'Contabilidade Informatizada', instructor: 'Dr. Roberto Lima', price: '100.000 kz', category: 'Contabilidade' },
    { title: 'Fiscalidade', instructor: 'Dra. Carla Mendes', price: '150.000 kz', category: 'Fiscal' },
    { title: 'Recursos Humanos', instructor: 'Prof. Marcos Souza', price: '70.000 kz', category: 'RH' },
    { title: 'Auditoria e Compliance', instructor: 'Dra. Beatriz Rocha', price: '120.000 kz', category: 'Auditoria' },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-12">
        <h1 className="font-serif italic text-5xl mb-2">Cursos Online</h1>
        <p className="font-mono text-xs uppercase tracking-widest opacity-50">Educação Profissional Continuada</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {courses.map((course, i) => (
          <div key={i} className="bg-white border border-[#141414] flex flex-col group cursor-pointer hover:-translate-y-2 transition-all duration-300 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <div className="aspect-video bg-[#F5F5F3] border-b border-[#141414] flex items-center justify-center overflow-hidden">
              <GraduationCap size={48} className="opacity-10 group-hover:scale-110 transition-all" />
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <p className="font-mono text-[8px] uppercase tracking-widest opacity-50 mb-2">{course.category}</p>
              <h3 className="font-serif italic text-lg mb-4 leading-tight">{course.title}</h3>
              <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-6">{course.instructor}</p>
              <div className="mt-auto flex justify-between items-center pt-4 border-t border-[#141414] border-opacity-10">
                <span className="font-serif italic text-xl">{course.price}</span>
                <button className="p-2 border border-[#141414] hover:bg-[#141414] hover:text-white transition-all">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModal, setAuthModal] = useState<{ isOpen: boolean, mode: 'login' | 'register' }>({ isOpen: false, mode: 'login' });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        } else {
          // Fallback for social logins or missing profiles
          const fallbackProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email!,
            displayName: firebaseUser.displayName || 'Utilizador',
            role: 'client',
            nif: 'N/A',
            company: 'N/A',
            phone: 'N/A',
            createdAt: serverTimestamp()
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), fallbackProfile);
          setProfile(fallbackProfile);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <LoadingScreen />;

  if (!user) {
    return (
      <>
        <LandingPage onAuth={(mode) => setAuthModal({ isOpen: true, mode })} />
        <AuthModal 
          isOpen={authModal.isOpen} 
          onClose={() => setAuthModal({ ...authModal, isOpen: false })} 
          initialMode={authModal.mode} 
        />
      </>
    );
  }

  const isAdmin = profile?.role === 'admin' || profile?.email === 'Jbbaredes@gmail.com' || profile?.email === 'vecislaumanuelvecislanyo@gmail.com';

  return (
    <Router>
      <div className="flex min-h-screen bg-[#E4E3E0]">
        <Sidebar user={user} role={profile?.role || 'client'} isAdmin={isAdmin} />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/documentos" element={<Documents profile={profile} />} />
            <Route path="/rh" element={<HR />} />
            <Route path="/cursos" element={<Courses />} />
            {isAdmin && <Route path="/admin" element={<AdminPanel />} />}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
