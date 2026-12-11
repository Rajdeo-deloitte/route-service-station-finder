import { useEffect,useId,useRef } from 'react';
import { Box,Chip,Stack,Typography } from '@mui/material';

export type Coordinate={latitude:number;longitude:number};
export type LocationSelection={
 query:string;
 coordinate:Coordinate;
 resolvedLabel:string;
 isResolved:boolean;
};

type Props={
 label:string;
 placeholder:string;
 value:LocationSelection;
 mapsReady:boolean;
 onChange:(value:LocationSelection)=>void;
 onError:(message:string)=>void;
};

export function LocationSearchField({label,placeholder,value,mapsReady,onChange,onError}:Props){
 const containerRef=useRef<HTMLDivElement|null>(null);
 const elementRef=useRef<google.maps.places.PlaceAutocompleteElement|null>(null);
 const valueRef=useRef(value);
 const onChangeRef=useRef(onChange);
 const onErrorRef=useRef(onError);
 const inputId=useId();

 useEffect(()=>{
  valueRef.current=value;
  if(elementRef.current&&elementRef.current.value!==value.query)elementRef.current.value=value.query;
 },[value]);

 useEffect(()=>{
  onChangeRef.current=onChange;
  onErrorRef.current=onError;
 },[onChange,onError]);

 useEffect(()=>{
  if(!mapsReady||!containerRef.current)return;
  const autocomplete=new google.maps.places.PlaceAutocompleteElement({
   placeholder,
   includedRegionCodes:['IN'],
   value:valueRef.current.query,
  });
  autocomplete.id=inputId;
  autocomplete.setAttribute('aria-label',label);
  autocomplete.style.width='100%';
  elementRef.current=autocomplete;
  let active=true;

  const handleInput=()=>{
   const query=autocomplete.value;
   if(query!==valueRef.current.query){
    onChangeRef.current({...valueRef.current,query,isResolved:false});
   }
  };

  const handleSelect=async(event:google.maps.places.PlacePredictionSelectEvent)=>{
   try{
    const place=event.placePrediction.toPlace();
    await place.fetchFields({fields:['formattedAddress','location','displayName']});
    if(!active)return;
    const location=place.location;
    if(!location){
     onErrorRef.current('Choose a suggested location so its coordinates can be resolved.');
     return;
    }
    const query=place.formattedAddress||place.displayName||autocomplete.value;
    onChangeRef.current({
     query,
     coordinate:{latitude:location.lat(),longitude:location.lng()},
     resolvedLabel:query,
     isResolved:true,
    });
   }catch{
    if(active)onErrorRef.current('Could not resolve the selected location. Please try again.');
   }
  };

  const handleError=()=>{
   if(active)onErrorRef.current('Place search is unavailable. Check the Google Maps browser key and enabled APIs.');
  };

  autocomplete.addEventListener('input',handleInput);
  autocomplete.addEventListener('gmp-select',handleSelect);
  autocomplete.addEventListener('gmp-error',handleError);
  containerRef.current.appendChild(autocomplete);

  return()=>{
   active=false;
   autocomplete.removeEventListener('input',handleInput);
   autocomplete.removeEventListener('gmp-select',handleSelect);
   autocomplete.removeEventListener('gmp-error',handleError);
   autocomplete.remove();
   elementRef.current=null;
  };
 },[mapsReady,label,placeholder,inputId]);

 return <Stack spacing={0.75} sx={{mb:2}}>
  <Typography component="label" htmlFor={inputId} variant="body2" fontWeight={600}>{label}</Typography>
  <Box
   ref={containerRef}
   sx={{
    '& gmp-place-autocomplete':{
     display:'block',
     width:'100%',
    },
   }}
  />
  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
   <Chip
    size="small"
    color={value.isResolved?'success':'default'}
    label={value.isResolved?'Location resolved':'Enter a location'}
   />
   <Typography variant="caption" color="text.secondary">
    {value.coordinate.latitude.toFixed(5)}, {value.coordinate.longitude.toFixed(5)}
   </Typography>
  </Stack>
 </Stack>;
}
