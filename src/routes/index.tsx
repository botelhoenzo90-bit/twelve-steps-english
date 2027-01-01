import { createFileRoute } from '@tanstack/react-router';
import { SchoolApp } from '@/components/SchoolApp';
import '../school.css?url';
export const Route = createFileRoute('/')({
 head:()=>({meta:[{title:'Twelve Steps English | Gestão escolar'},{name:'description',content:'Sistema demonstrativo de matrículas, contratos e gestão de escola de inglês EAD.'}],links:[{rel:'preconnect',href:'https://fonts.googleapis.com'},{rel:'preconnect',href:'https://fonts.gstatic.com',crossOrigin:'anonymous'}]}),
 component:SchoolApp,
});
