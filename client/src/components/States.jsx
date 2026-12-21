import { LoaderCircle, PackageSearch, AlertCircle } from 'lucide-react';
export function Loading({text='იტვირთება...'}){return <div className="state-box"><LoaderCircle className="spin" size={28}/><span>{text}</span></div>}
export function Empty({title='პროდუქტები ვერ მოიძებნა',text='შეცვალე ძიება ან ფილტრები.'}){return <div className="state-box empty-state"><PackageSearch size={36}/><b>{title}</b><span>{text}</span></div>}
export function ErrorState({message,retry}){return <div className="state-box error-state"><AlertCircle size={30}/><b>მონაცემების ჩატვირთვა ვერ მოხერხდა</b><span>{message}</span>{retry&&<button className="btn btn-secondary" onClick={retry}>ხელახლა ცდა</button>}</div>}
