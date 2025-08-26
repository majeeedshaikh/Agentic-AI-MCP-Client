import crypto from 'node:crypto';


export function signCloudinary(params:{ timestamp:number; folder?:string; public_id?:string }){
const apiSecret = process.env.CLOUDINARY_API_SECRET!;
const toSign = Object.entries(params)
.filter(([_,v])=> v!==undefined && v!==null)
.sort(([a],[b])=> a.localeCompare(b))
.map(([k,v])=> `${k}=${v}`)
.join('&');
const signature = crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
return signature;
}