'use client';

import { useState } from 'react';
import * as dateFns from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Lock, Unlock } from 'lucide-react';

export default function Home() {
  // Giriş yapan kullanıcı durumu (Kullanıcı 1 için true, diğerleri için false)
  const [isAdmin, setIsAdmin] = useState(false);
  // Seçili olan gün (Varsayılan olarak bugün)
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Örnek veri: Normalde burası veritabanından (Supabase) gelecek.
  // Şimdilik test etmek için geçici bir hafıza (state) kuruyoruz.
  const [slots, setSlots] = useState<{ [key: string]: boolean }>({
    '09:00': true,
    '09:30': false,
    '10:00': true,
    '10:30': true,
    '11:00': false,
  });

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

  // Bir saate tıklandığında çalışacak fonksiyon
  const handleSlotClick = (time: string) => {
    // EĞER Giriş yapılmadıysa (Admin değilse) tıklamayı engelle!
    if (!isAdmin) {
      alert("Bu durumu yalnızca yetkili Kullanıcı 1 değiştirebilir!");
      return;
    }

    // Admin ise durumu tersine çevir (True ise False, False ise True yap)
    setSlots((prev) => ({
      ...prev,
      [time]: !prev[time],
    }));
  };

  // Basit haftalık gün şeridi oluşturma (Mobil için yatay kaydırma)
  const currentWeekStart = dateFns.startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => dateFns.addDays(currentWeekStart, i));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12">
      {/* ÜST BAR (HEADER) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-4 py-3 shadow-sm">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Calendar className="text-blue-600 w-5 h-5" />
            <span className="font-bold text-lg">Randevu Takvimi</span>
          </div>
          
          {/* Giriş Yapma Butonu (Simülasyon) */}
          <button
            onClick={() => setIsAdmin(!isAdmin)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-full transition-all ${
              isAdmin 
                ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isAdmin ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            {isAdmin ? 'Yönetici Çıkışı' : 'Kullanıcı 1 Girişi'}
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 mt-6">
        {/* MOBİL UYUMLU YATAY TAKVİM ŞERİDİ */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6">
          <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">Gün Seçin</h2>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none snap-x">
            {weekDays.map((day) => {
              const isSelected = dateFns.format(day, 'yyyy-MM-dd') === dateFns.format(selectedDate, 'yyyy-MM-dd');
              return (
                <button
                  key={day.toString()}
                  onClick={() => setSelectedDate(day)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl min-w-[60px] snap-start transition-all ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-100 scale-105'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xs opacity-75">{dateFns.format(day, 'EEEEEE', { locale: tr })}</span>
                  <span className="text-lg font-bold mt-1">{dateFns.format(day, 'd')}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SAAT DİLİMLERİ LİSTESİ */}
        <div className="space-y-2">
          <div className="flex justify-between items-center px-1 mb-3">
            <h3 className="font-bold text-slate-700">
              {dateFns.format(selectedDate, 'dd MMMM yyyy', { locale: tr })} Saatleri
            </h3>
            <span className="text-xs text-slate-400">
              {isAdmin ? '🔴 Düzenleme Modu Açık' : '👁️ Salt Okunur Mod'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {generateTimeSlots().map((time) => {
              // Eğer saat belirtilmemişse varsayılan olarak "true" (Uygun) kabul et
              const isAvailable = slots[time] !== false; 

              return (
                <button
                  key={time}
                  onClick={() => handleSlotClick(time)}
                  className={`w-full flex justify-between items-center p-4 rounded-xl border transition-all text-left ${
                    isAvailable
                      ? 'bg-emerald-50/60 border-emerald-200 hover:bg-emerald-50 text-emerald-900'
                      : 'bg-rose-50/60 border-rose-200 hover:bg-rose-50 text-rose-900'
                  } ${isAdmin ? 'active:scale-[0.99] cursor-pointer' : 'cursor-default'}`}
                >
                  <span className="font-semibold text-base">{time}</span>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    isAvailable ? 'bg-emerald-200 text-emerald-800' : 'bg-rose-200 text-rose-800'
                  }`}>
                    {isAvailable ? 'UYGUN' : 'DOLU'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}