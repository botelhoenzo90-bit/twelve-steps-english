import { createFileRoute } from '@tanstack/react-router';
import { SchoolApp } from '@/components/SchoolApp';
import '../school.css';
import landingCss from '../landing.css?url';
export const Route = createFileRoute('/')({
 head:()=>({meta:[{title:'More Chances English School | Sua chance de falar inglês'},{name:'description',content:'Conheça a More Chances: curso presencial de inglês do básico ao avançado, metodologia em cinco pilares e ficha de inscrição demonstrativa.'},{property:'og:title',content:'More Chances English School | Sua chance de falar inglês'},{property:'og:description',content:'Mais inglês. Mais possibilidades. Conheça o curso e comece sua jornada.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}],links:[{rel:'stylesheet',href:landingCss},{rel:'preconnect',href:'https://fonts.googleapis.com'},{rel:'preconnect',href:'https://fonts.gstatic.com',crossOrigin:'anonymous'}]}),
 component:SchoolApp,
});
