import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { officialEventSchema, type OfficialEvent } from '@/config/official-event';
import { updateOfficialEvent } from '@/functions/announcement';
import { firebaseAuth } from '@/integrations/firebase/client';

const times = [
  ['opensAt','Registration opens (optional)'], ['deadline','Registration closes'],
  ['resultsAt','Selection announcement'], ['startsAt','First sitting'], ['endsAt','Last sitting'],
] as const;
export function istInput(value:string|null) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  return new Date(Date.parse(value)+330*60_000).toISOString().slice(0,16);
}
export function OfficialEventEditor({info,onSaved}:{info:OfficialEvent;onSaved?:()=>void}) {
  const cache=useQueryClient();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const fields: Record<string,unknown> = Object.fromEntries(form);
    fields['countdown']=form.has('countdown');
    for(const [key] of times){
      const value=String(form.get(key)||'');
      fields[key]=value===istInput(info[key]) ? info[key] : value ? value+':00+05:30' : null;
    }
    const parsed=officialEventSchema.safeParse(fields);
    if(!parsed.success){setMessage(parsed.error.issues[0]?.message || 'Check the dates.');return;}
    setBusy(true);
    try{
      const user=firebaseAuth?.currentUser;
      if(!user) throw new Error('Sign in again to edit the event.');
      await updateOfficialEvent({data:{idToken:await user.getIdToken(),info:parsed.data}});
      await Promise.all(['admin-announcement','event-announcement','public-data'].map(key=>cache.invalidateQueries({queryKey:[key]})));
      onSaved?.();
      setMessage('Official event details saved.');
    }catch(e){setMessage(e instanceof Error?e.message:'Event settings could not be saved.');}
    finally{setBusy(false);}
  }
  return <details className="yds-card p-5"><summary className="font-semibold cursor-pointer">Official event settings</summary>
    <form onSubmit={submit} className="mt-4 space-y-4"><p>All schedule times are in India Standard Time.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {([['name','Event name'],['edition','Edition'],['venue','Venue'],['contact','Contact email'],['reporting','Reporting instructions']] as const).map(([key,label])=><label key={key}>{label}<input name={key} type={key==='contact'?'email':'text'} required={key!=='reporting'} defaultValue={info[key]} className="yds-search-input w-full"/></label>)}
        {times.map(([key,label])=><label key={key}>{label}<input className="yds-search-input w-full" name={key} type="datetime-local" required={key!=='opensAt'} defaultValue={istInput(info[key])}/></label>)}
      </div>
      <label><input type="checkbox" name="countdown" defaultChecked={info.countdown}/> Show the summit countdown</label>
      <button className="yds-nav-btn active" type="submit" disabled={busy}>{busy?'Saving…':'Save official details'}</button>
      <p role="status">{message}</p>
    </form></details>;
}
