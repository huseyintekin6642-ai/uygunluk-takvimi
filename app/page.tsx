'use client';

import { useState, useEffect } from 'react';
import * as dateFns from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Lock, Unlock, Loader2 } from 'lucide-react';
import { supabase } from '../supabase';

export default function Home() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false); // Pencereyi açıp kapatan anahtar
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [slots, setSlots] = useState<{ [key: string]: boolean }>({});

  const formattedDate = dateFns.format(selectedDate, 'yyyy-MM-dd');

  // Supabase'den seçilen güne ait saatleri çekme
  useEffect(() => {
    async function fetchSlots() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('slots')
          .select('*')
          .eq('date', formattedDate);

        if (!error && data) {
          const initialSlots: { [key: string]: boolean } = {};
          data.forEach((slot) => {
            initialSlots[slot.time] = slot.is_available;
          });
          setSlots(initialSlots);
        }
      } catch (e) {
        console.log("Veritabanı bağlantısı henüz hazır değil.");
      }
      setLoading(false);
    }
    fetchSlots();
  }, [formattedDate]);

  // Giriş Yapmış Kullanıcı Kontrolü
  useEffect(() => {
    if (supabase && supabase.auth) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setIsAdmin(!!session);
      });
    }
  }, []);

  // 09:00 - 22:00 arası yarım saatlik dilimleri üreten fonksiyon
  const generateTimeSlots = () => {
    const times = [];
    for (let hour = 9; hour < 22; hour++) {
      const hourStr = hour.toString().padStart(2, '0');
      times.push(`${hourStr}:00`);
      times.push(`${hourStr}:30`);
    }
    return times;
  };

  // Giriş Yapma Fonksiyonu
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      alert('Giriş başarısız: ' + error.message);
    } else {
      setIsAdmin(true);
      setShowLoginModal(false); // Giriş başarılıysa pencereyi kapat
    }
  };

  // Çıkış Yapma Fonksiyonu
  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
  };

  // Saat Dilimine Tıklama Fonksiyonu
  const handleSlotClick = async (time: string) => {
    if (!isAdmin) {
      alert("Bu durumu yalnızca yetkili Yönetici değiştirebilir!");
      return;
    }

    const currentStatus = slots[time] !== false;
    const newStatus = !currentStatus;

    setSlots((prev) => ({ ...prev, [time]: newStatus }));

    const { error } = await supabase
      .from('slots')
      .upsert(
        { date: formattedDate, time: time, is_available: newStatus },
        { onConflict: 'date,time' }
      );

    if (error) {
      alert('Veritabanı güncellenirken hata oluştu!');
      setSlots((prev) => ({ ...prev, [time]: currentStatus }));
    }
  };

  const currentWeekStart = dateFns.startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => dateFns.addDays(currentWeekStart, i));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12">
      {/* ÜST BAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 shadow-sm">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Calendar className="text-blue-600 w-5 h-5" />
            <span className="font-bold text-lg">Randevu Takvimi</span>
          </div>
          
          {/* BUTONA BASINCA MODAL'I AÇAN KISIM */}
          <button
            onClick={isAdmin ? handleLogout : () => setShowLoginModal(true)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full transition-all ${
              isAdmin ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isAdmin ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            {isAdmin ? 'Yönetici Çıkışı' : 'Yönetici Girişi'}
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 mt-6">
        {/* YATAY TAKVİM ŞERİDİ */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6">
          <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">Gün Seçin</h2>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none snap-x">
            {weekDays.map((day) => {
              const isSelected = dateFns.format(day, 'yyyy-MM-dd') === formattedDate;
              return (
                <button
                  key={day.toString()}
                  onClick={() => setSelectedDate(day)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl min-w-[60px] snap-start transition-all ${
                    isSelected ? 'bg-blue-600 text-white shadow-md scale-105' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xs opacity-75">{dateFns.format(day, 'EEEEEE', { locale: tr })}</span>
                  <span className="text-lg font-bold mt-1">{dateFns.format(day, 'd')}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SAAT LİSTESİ */}
        <div className="space-y-2">
          <div className="flex justify-between items-center px-1 mb-3">
            <h3 className="font-bold text-slate-700">{dateFns.format(selectedDate, 'dd MMMM yyyy', { locale: tr })}</h3>
            <span className="text-xs text-slate-400">{isAdmin ? '🔴 Düzenleme Modu' : '👁️ Salt Okunur'}</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {generateTimeSlots().map((time) => {
                const isAvailable = slots[time] !== false;
                return (
                  <button
                    key={time}
                    onClick={() => handleSlotClick(time)}
                    className={`w-full flex justify-between items-center p-4 rounded-xl border transition-all text-left ${
                      isAvailable ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' : 'bg-rose-50/60 border-rose-200 text-rose-900'
                    } ${isAdmin ? 'active:scale-[0.99] cursor-pointer' : 'cursor-default'}`}
                  >
                    <span className="font-semibold text-base">{time}</span>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${isAvailable ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-200 text-rose-800'}`}>
                      {isAvailable ? 'UYGUN' : 'DOLU'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* GİRİŞ PENCERESİ (MODAL) */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl w-full max-w-sm shadow-xl">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Yönetici Girişi</h3>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">E-posta</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 border rounded-xl" required />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Şifre</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 border rounded-xl" required />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowLoginModal(false)} className="w-1/2 p-2.5 border rounded-xl text-sm font-semibold">İptal</button>
                <button type="submit" className="w-1/2 p-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">Giriş Yap</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}