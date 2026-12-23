import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { getRate, getHistory, saveConversion, deleteHistory } from './api';
import type { Rate, Conversion } from './api';

import { currencies } from '../../shared/currencies.js';
import { isValidAmount, multiplyMoney } from '../../shared/money.js';
import { usesJava } from './api';

const format = (value: string | number) => {
  if (typeof value === 'string' && /^\d+\.\d{2}$/.test(value)) {
    const [whole, fraction] = value.split('.');
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + fraction;
  }
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
const formatRate = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 8 });
const msg = (error: unknown) => error instanceof Error ? error.message : 'เกิดข้อผิดพลาด';
function CurrencySelect({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="currency-field"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}>
    {currencies.map(([code, flag, name]) => <option key={code} value={code}>{flag}  {code} — {name}</option>)}
  </select></label>;
}
export default function App() {
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('THB');
  const [rate, setRate] = useState<Rate | null>(null);
  const [loading, setLoading] = useState(true);
  const [rateError, setRateError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [history, setHistory] = useState<Conversion[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Conversion['id'] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const number = Number(amount);
  const valid = isValidAmount(amount);
  const activeRate = rate?.from === from && rate?.to === to ? rate : null;
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setRate(null); setRateError(''); setNotice(''); setActionError('');
    getRate(from, to, controller.signal).then(value => { if (!controller.signal.aborted) setRate(value); }).catch(error => {
      if (!controller.signal.aborted) setRateError(msg(error));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [from, to, refresh]);
  async function loadHistory() {
    setHistoryLoading(true); setHistoryError('');
    try { setHistory(await getHistory()); }
    catch (error) { setHistoryError(msg(error)); }
    finally { setHistoryLoading(false); }
  }
  useEffect(() => { void loadHistory(); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || !activeRate || saving || historyLoading || deleting !== null) return;
    setSaving(true); setActionError(''); setNotice('');
    try {
      const entry = await saveConversion(number, from, to);
      setRate(entry);
      setHistory(old => [entry, ...old].slice(0, 50));
      setNotice('บันทึกประวัติเรียบร้อยแล้ว');
    } catch (error) { setActionError(msg(error)); }
    finally { setSaving(false); }
  }
  async function remove(id: Conversion['id']) {
    setDeleting(id); setHistoryError('');
    try { await deleteHistory(id); setHistory(old => old.filter(item => item.id !== id)); }
    catch (error) { setHistoryError(msg(error)); }
    finally { setDeleting(null); }
  }
  return <div className="shell">
    <header className="header"><a className="brand" href="./"><span className="brand-mark">⇄</span> <span>Currency<span className="brand-accent">.</span></span></a><span className="header-note">อัตราแลกเปลี่ยนอ้างอิง</span></header>
    <main>
      <section className="intro"><h1>แปลงสกุลเงิน<span>.</span></h1><p>ตรวจสอบอัตราแลกเปลี่ยนล่าสุด คำนวณ และเก็บประวัติของคุณ</p></section>
      <div className="layout">
        <section className="panel converter" aria-labelledby="convert-heading">
          <div className="panel-top"><h2 id="convert-heading">แปลงสกุลเงิน</h2><button className="quiet refresh" onClick={() => setRefresh(n => n+1)} disabled={loading || saving}>↻ รีเฟรช</button></div>
          <form onSubmit={submit}>
            <label className="amount-field"><span>จำนวนเงิน</span><div className="amount-wrap"><input type="number" inputMode="decimal" min="0.01" max="1000000000000" step="0.01" value={amount} onChange={e=>{setAmount(e.target.value);setNotice('');setActionError('');}} required disabled={saving}/><span>{from}</span></div></label>
            <div className="presets" aria-label="เลือกจำนวนเงินอย่างรวดเร็ว">
              {[100, 500, 1000, 5000].map(value => <button key={value} type="button" className={number === value ? 'preset selected' : 'preset'} onClick={() => { setAmount(String(value)); setNotice(''); setActionError(''); }} disabled={saving} aria-pressed={number === value}>{value.toLocaleString('en-US')}</button>)}
            </div>
            <div className="fields" aria-label="เลือกสกุลเงิน">
              <fieldset disabled={saving} className="currency-group"><CurrencySelect label="จาก" value={from} onChange={setFrom}/>
              <button className="swap" type="button" aria-label="สลับสกุลเงิน" title="สลับสกุลเงิน" onClick={()=>{setFrom(to);setTo(from)}}>⇄</button>
              <CurrencySelect label="เป็น" value={to} onChange={setTo}/></fieldset>
            </div>
            <div className="result" aria-live="polite"><span className="result-label">จำนวนเงินที่ได้รับโดยประมาณ</span>
              <div className="result-amount">{loading ? '…' : valid && activeRate ? format(multiplyMoney(amount, activeRate.rate)) : '—'} <span>{to}</span></div>
              <p>{activeRate ? '1 ' + from + ' = ' + formatRate(activeRate.rate) + ' ' + to : loading ? 'กำลังดึงอัตราแลกเปลี่ยน…' : 'ไม่มีอัตราแลกเปลี่ยน'}</p>
              {activeRate?.date ? <small>วันที่อ้างอิง {activeRate.date}</small> : activeRate && from === to ? <small>สกุลเงินเดียวกัน ไม่มีการใช้อัตราแลกเปลี่ยน</small> : null}
            </div>
            {!valid && amount !== '' && <p className="error">กรุณากรอกจำนวนเงินมากกว่า 0 ไม่เกิน 1 ล้านล้าน และทศนิยมไม่เกิน 2 ตำแหน่ง</p>}
            {rateError && <p role="alert" className="error">{rateError}</p>}
            {actionError && <p role="alert" className="error">{actionError}</p>}
            {notice && <p role="status" className="success">{notice}</p>}
            <button className="primary" disabled={!valid || !activeRate || loading || saving || historyLoading || deleting !== null}>{saving ? 'กำลังบันทึก…' : 'แปลงและบันทึกประวัติ'} <span>→</span></button>
          </form>
          <p className="footnote">ข้อมูลอ้างอิงจาก <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a> ไม่ใช่ราคาเรียลไทม์หรือราคาซื้อขายของธนาคาร</p>
        </section>
        <section className="panel history" aria-labelledby="history-heading">
          <div className="panel-top"><h2 id="history-heading">ประวัติการแปลง</h2><button className="quiet" disabled={historyLoading || saving || deleting !== null} onClick={loadHistory}>↻ รีเฟรช</button></div>
          <p className="muted">แสดง 50 รายการล่าสุดในเบราว์เซอร์นี้</p>
          {historyError && <p role="alert" className="error">{historyError}</p>}
          {historyLoading ? <div className="empty">กำลังโหลดประวัติ…</div> : history.length === 0 ? <div className="empty"><span className="empty-icon">↔</span><strong>ยังไม่มีประวัติ</strong><p>รายการที่บันทึกจะแสดงที่นี่</p></div> :
            <ul className="history-list">{history.map(item => <li key={item.id}><div className="history-entry"><strong>{format(item.amount)} {item.from} <span>→</span> {format(item.result)} {item.to}</strong><small>{new Date(item.createdAt).toLocaleString('th-TH')} · 1 {item.from} = {formatRate(item.rate)} {item.to}</small></div><button className="remove" aria-label={'ลบรายการ ' + item.id} onClick={()=>remove(item.id)} disabled={deleting !== null || saving}>{deleting === item.id ? '…' : 'ลบ'}</button></li>)}</ul>}
          <p className="footnote history-note">{usesJava ? 'โหมด Java: ประวัติเก็บใน H2 ตามการตั้งค่าของ Backend' : 'ประวัติเก็บในเบราว์เซอร์นี้ ไม่หายเมื่อรีเฟรช แต่อาจหายเมื่อเคลียร์ข้อมูลเว็บไซต์'}</p>
        </section>
      </div>
    </main>
    <footer>Currency Converter <span>·</span> {usesJava ? 'React + Spring Boot' : 'React + Vercel Functions'}</footer>
  </div>;
}
