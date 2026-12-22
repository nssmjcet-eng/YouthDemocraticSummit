import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ImageInput } from '@/components/ImageInput';
import { uploadImage } from '@/functions/public';
import { adminGetHouseProfiles, adminSaveHouseProfile } from '@/functions/sansad';

type Profile = { id: string; name: string; photoId: string | null; chair: boolean };
const offices: Record<string,string> = {LOK_SABHA:'Speaker of Lok Sabha', RAJYA_SABHA:'Chairperson of Rajya Sabha', JOINT_SITTING:'Joint sitting chair'};

export function HouseProfiles({token}:{token:()=>Promise<string>}) {
  const [id, select] = useState('LOK_SABHA');
  const profiles = useQuery({queryKey:['house-profiles'],queryFn:async()=>adminGetHouseProfiles({data:{idToken:await token()}})});
  if (profiles.isError) return <button onClick={()=>void profiles.refetch()}>Retry loading House profiles</button>;
  if (!profiles.data) return <p>Loading chairs and members…</p>;
  const current = profiles.data.find(p=>p.id === id);
  return <section className="space-y-4"><h3>Chairs and member portraits</h3>
    <label className="block">House chair or roster member
      <select className="block mt-2 p-2 max-w-full border" value={id} onChange={e=>select(e.target.value)}>
        {profiles.data.map(p=><option key={p.id} value={p.id}>{offices[p.id] || (p.id+' · '+p.name)}</option>)}
      </select>
    </label>
    {current && <ProfileEditor key={id} profile={current} token={token} refresh={()=>profiles.refetch()}/>}
  </section>;
}

function ProfileEditor({profile,token,refresh}:{profile:Profile;token:()=>Promise<string>;refresh:()=>Promise<unknown>}) {
  const [name,setName] = useState(profile.name);
  const [image,setImage] = useState<{base64:string;filename:string;contentType:string} | null>();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function save() {
    setBusy(true); setMessage('');
    try {
      const idToken = await token();
      if (image && !['image/jpeg','image/png','image/webp'].includes(image.contentType)) throw Error('Choose a JPG, PNG or WebP portrait.');
      const photoId = image ? (await uploadImage({data:{...image,idToken,kind:'portrait'}})).id : image;
      await adminSaveHouseProfile({data:{idToken,id:profile.id,...(profile.chair?{name:name.trim()}:{}),...(photoId!==undefined?{photoId}:{})}});
      await refresh(); setImage(undefined); setMessage('Profile saved.');
    } catch(e) {setMessage(e instanceof Error ? e.message : 'Unable to save profile.');}
    finally {setBusy(false);}
  }
  return <fieldset disabled={busy} className="space-y-3 max-w-lg">
    {profile.chair && <label className="block">Presiding officer’s display name<input className="block mt-2 p-2 border w-full" value={name} maxLength={100} onChange={e=>setName(e.target.value)} /></label>}
    <ImageInput portrait key={profile.id+(profile.photoId||'')} label={profile.chair ? "Presiding officer portrait" : "Member portrait"} currentImageUrl={image === null ? null : profile.photoId ? '/api/images/'+profile.photoId : null} onImageSelect={(base64,filename,contentType)=>setImage(base64?{base64,filename,contentType}:null)}/>
    <button type="button" className="summit-button" disabled={busy || (profile.chair ? !name.trim() : image===undefined)} onClick={()=>void save()}>{busy?'Saving…':'Save profile'}</button>
    <p role="status">{message}</p>
  </fieldset>;
}
