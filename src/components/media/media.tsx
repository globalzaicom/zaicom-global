import {DocumentSchema} from "@/lib/types/document";
import { CustomImage } from "@/components/media/image";


function urlGenerator(document:DocumentSchema): string {
    return `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${document.key}`
}

interface MediaProps{
    document:DocumentSchema,
    alt:string,
    width:number,
    height:number,
    className?:string
}

export function Media({document,alt,width,height,className}:MediaProps) {
    const url = urlGenerator(document);
    const mimeType = document.mimeType;
    return mimeType.startsWith("image") &&(
        <CustomImage src={url} alt={alt} width={width} height={height} className={className}/>
    )
}


