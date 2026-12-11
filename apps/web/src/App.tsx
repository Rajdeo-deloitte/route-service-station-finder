import { FormEvent,useCallback,useEffect,useRef,useState } from 'react';
import { Alert,AppBar,Box,Button,Card,CardContent,Chip,CircularProgress,Collapse,Container,Divider,Grid,Stack,TextField,Toolbar,Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search'; import BuildIcon from '@mui/icons-material/Build'; import LocationOnIcon from '@mui/icons-material/LocationOn'; import SwapVertIcon from '@mui/icons-material/SwapVert';
import { Coordinate,LocationSearchField,LocationSelection } from './LocationSearchField';
type Station={id:string;name:string;address:string;city:string;state:string;phone:string|null;services:string[];opening_hours:string|null;latitude:number;longitude:number;distance_from_route_meters:number;progress_fraction:number};
type Result={route:{encodedPolyline:string;distanceMeters:number;duration:string};corridorMeters:number;count:number;stations:Station[]};
const API=import.meta.env.VITE_API_BASE_URL||'http://localhost:3000/api/v1'; const KEY=import.meta.env.VITE_GOOGLE_MAPS_API_KEY||'';
const samples={
 Pune:{query:'Pune, Maharashtra, India',coordinate:{latitude:18.5204,longitude:73.8567},resolvedLabel:'Pune, Maharashtra, India',isResolved:true},
 Mumbai:{query:'Mumbai, Maharashtra, India',coordinate:{latitude:19.076,longitude:72.8777},resolvedLabel:'Mumbai, Maharashtra, India',isResolved:true},
 Bengaluru:{query:'Bengaluru, Karnataka, India',coordinate:{latitude:12.9716,longitude:77.5946},resolvedLabel:'Bengaluru, Karnataka, India',isResolved:true},
 Mysuru:{query:'Mysuru, Karnataka, India',coordinate:{latitude:12.2958,longitude:76.6394},resolvedLabel:'Mysuru, Karnataka, India',isResolved:true},
};

let googleMapsLoadPromise:Promise<void>|null=null;

function loadGoogleMaps():Promise<void>{
 if(window.google?.maps?.places)return Promise.resolve();
 if(googleMapsLoadPromise)return googleMapsLoadPromise;
 googleMapsLoadPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&libraries=geometry,places&v=weekly`;
  script.async=true;
  script.onload=()=>resolve();
  script.onerror=()=>{
   googleMapsLoadPromise=null;
   reject(new Error('Google Maps could not be loaded. Check the browser key and enabled APIs.'));
  };
  document.head.appendChild(script);
 });
 return googleMapsLoadPromise;
}

export default function App(){
 const [origin,setOrigin]=useState<LocationSelection>(samples.Pune);
 const [destination,setDestination]=useState<LocationSelection>(samples.Mumbai);
 const [result,setResult]=useState<Result|null>(null);
 const [loading,setLoading]=useState(false);
 const [mapsReady,setMapsReady]=useState(false);
 const [showCoordinates,setShowCoordinates]=useState(false);
 const [error,setError]=useState('');
 const mapEl=useRef<HTMLDivElement>(null);
 const mapRef=useRef<google.maps.Map|null>(null);
 const overlays=useRef<Array<google.maps.Marker|google.maps.Polyline>>([]);
 const handleLocationError=useCallback((message:string)=>setError(message),[]);

 useEffect(()=>{
  if(!KEY||!mapEl.current)return;
  let active=true;
  loadGoogleMaps().then(()=>{
   if(!active)return;
   setMapsReady(true);
   mapRef.current=new google.maps.Map(mapEl.current!,{center:{lat:20.5937,lng:78.9629},zoom:5,mapTypeControl:false,streetViewControl:false});
  }).catch((reason:unknown)=>{if(active)setError(reason instanceof Error?reason.message:'Google Maps could not be loaded.');});
  return()=>{active=false;};
 },[]);

 useEffect(()=>{
  if(!result||!mapRef.current||!window.google)return;
  overlays.current.forEach(x=>x.setMap(null));
  const path=google.maps.geometry.encoding.decodePath(result.route.encodedPolyline);
  const route=new google.maps.Polyline({path,strokeColor:'#00695c',strokeOpacity:1,strokeWeight:5,map:mapRef.current});
  const bounds=new google.maps.LatLngBounds();
  path.forEach(p=>bounds.extend(p));
  const ms=result.stations.map(s=>{
   const m=new google.maps.Marker({position:{lat:s.latitude,lng:s.longitude},map:mapRef.current,title:s.name});
   bounds.extend(m.getPosition()!);
   return m;
  });
  overlays.current=[route,...ms];
  mapRef.current.fitBounds(bounds);
 },[result]);

 async function resolveLocation(selection:LocationSelection):Promise<LocationSelection>{
  if(selection.isResolved)return selection;
  if(!mapsReady)throw new Error('Enter coordinates or add a valid Google Maps browser key to resolve a location.');
  const response=await new google.maps.Geocoder().geocode({address:selection.query,componentRestrictions:{country:'in'}});
  const first=response.results[0];
  if(!first?.geometry?.location)throw new Error(`Could not resolve "${selection.query}". Choose a suggestion or enter coordinates.`);
  return {
   query:first.formatted_address||selection.query,
   coordinate:{latitude:first.geometry.location.lat(),longitude:first.geometry.location.lng()},
   resolvedLabel:first.formatted_address||selection.query,
   isResolved:true,
  };
 }

 async function submit(e:FormEvent){
  e.preventDefault();
  setLoading(true);
  setError('');
  try{
   const [resolvedOrigin,resolvedDestination]=await Promise.all([resolveLocation(origin),resolveLocation(destination)]);
   setOrigin(resolvedOrigin);
   setDestination(resolvedDestination);
   const r=await fetch(`${API}/route-search`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origin:resolvedOrigin.coordinate,destination:resolvedDestination.coordinate,corridorMeters:5000})});
   const body=await r.json();
   if(!r.ok)throw new Error(body.message||'Search failed');
   setResult(body);
  }catch(x){setError(x instanceof Error?x.message:'Search failed');}finally{setLoading(false);}
 }

 function selectSample(nextOrigin:LocationSelection,nextDestination:LocationSelection){
  setOrigin(nextOrigin);
  setDestination(nextDestination);
  setResult(null);
 }

 function swapLocations(){
  setOrigin(destination);
  setDestination(origin);
  setResult(null);
 }

 return <>
  <AppBar position="static"><Toolbar><BuildIcon sx={{mr:1}}/><Typography variant="h6">AutoCare Route Assist</Typography></Toolbar></AppBar>
  <Container maxWidth="xl" sx={{py:3}}>
   <Grid container spacing={3}>
    <Grid size={{xs:12,md:4}}>
     <Card>
      <CardContent component="form" onSubmit={submit}>
       <Typography variant="h4" gutterBottom>Find service stations</Typography>
       <Typography color="text.secondary" sx={{mb:2}}>Search by city or place, or enter exact coordinates.</Typography>
       <LocationSearchField label="Starting location" placeholder="Search a city or place" value={origin} mapsReady={mapsReady} onChange={setOrigin} onError={handleLocationError}/>
       <Box sx={{display:'flex',justifyContent:'center',mb:1}}>
        <Button size="small" startIcon={<SwapVertIcon/>} onClick={swapLocations}>Swap locations</Button>
       </Box>
       <LocationSearchField label="Destination" placeholder="Search a city or place" value={destination} mapsReady={mapsReady} onChange={setDestination} onError={handleLocationError}/>
       <Button size="small" onClick={()=>setShowCoordinates(value=>!value)} sx={{mb:1}}>{showCoordinates?'Hide coordinates':'Enter coordinates instead'}</Button>
       <Collapse in={showCoordinates}>
        <CoordinateFields title="Start coordinates" value={origin.coordinate} onChange={coordinate=>setOrigin({...origin,coordinate,resolvedLabel:'Manual coordinates',isResolved:true})}/>
        <CoordinateFields title="Destination coordinates" value={destination.coordinate} onChange={coordinate=>setDestination({...destination,coordinate,resolvedLabel:'Manual coordinates',isResolved:true})}/>
       </Collapse>
       <Stack direction="row" spacing={1} sx={{mb:2}} flexWrap="wrap" useFlexGap>
        <Button size="small" onClick={()=>selectSample(samples.Pune,samples.Mumbai)}>Pune → Mumbai</Button>
        <Button size="small" onClick={()=>selectSample(samples.Bengaluru,samples.Mysuru)}>Bengaluru → Mysuru</Button>
       </Stack>
       <Button type="submit" fullWidth size="large" variant="contained" startIcon={loading?<CircularProgress size={18} color="inherit"/>:<SearchIcon/>} disabled={loading}>Search route</Button>
       {error&&<Alert severity="error" sx={{mt:2}}>{error}</Alert>}
       {!KEY&&<Alert severity="warning" sx={{mt:2}}>Add VITE_GOOGLE_MAPS_API_KEY to enable place search and the map. Coordinate search still works.</Alert>}
      </CardContent>
     </Card>
     {result&&<Card sx={{mt:2}}><CardContent><Typography variant="h6">{result.count} stations found</Typography><Typography>{(result.route.distanceMeters/1000).toFixed(1)} km • {result.route.duration.replace('s',' seconds')}</Typography><Typography variant="body2" color="text.secondary" sx={{mt:1}}>{origin.resolvedLabel} → {destination.resolvedLabel}</Typography></CardContent></Card>}
    </Grid>
    <Grid size={{xs:12,md:8}}>
     <Box ref={mapEl} sx={{height:{xs:360,md:560},borderRadius:3,bgcolor:'#dfe8e6',display:'grid',placeItems:'center',overflow:'hidden'}}>{!KEY&&<Typography color="text.secondary">Map appears after Google Maps key is configured</Typography>}</Box>
    </Grid>
   </Grid>
   {result&&<Box sx={{mt:3}}><Typography variant="h5" sx={{mb:2}}>Recommended stations along the route</Typography><Grid container spacing={2}>{result.stations.map((s,i)=><Grid size={{xs:12,sm:6,lg:4}} key={s.id}><Card variant="outlined"><CardContent><Stack direction="row" justifyContent="space-between"><Typography variant="h6">{s.name}</Typography><Chip label={`#${i+1}`} color="primary" size="small"/></Stack><Stack direction="row" spacing={1} sx={{my:1}}><LocationOnIcon color="action"/><Typography variant="body2">{s.address}, {s.city}, {s.state}</Typography></Stack><Typography color="primary" fontWeight={600}>{(s.distance_from_route_meters/1000).toFixed(1)} km from route</Typography><Divider sx={{my:1.5}}/><Stack direction="row" gap={1} flexWrap="wrap">{s.services.map(x=><Chip key={x} label={x} size="small"/>)}</Stack></CardContent></Card></Grid>)}</Grid></Box>}
  </Container>
 </>;
}

function CoordinateFields({title,value,onChange}:{title:string;value:Coordinate;onChange:(value:Coordinate)=>void}){
 return <Box sx={{mb:2}}>
  <Typography fontWeight={600} sx={{mb:1}}>{title}</Typography>
  <Stack direction="row" spacing={1}>
   <TextField label="Latitude" type="number" inputProps={{step:'any'}} value={value.latitude} onChange={event=>onChange({...value,latitude:Number(event.target.value)})}/>
   <TextField label="Longitude" type="number" inputProps={{step:'any'}} value={value.longitude} onChange={event=>onChange({...value,longitude:Number(event.target.value)})}/>
  </Stack>
 </Box>;
}
