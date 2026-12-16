import Image from 'next/image'

interface ImageProps {
  src: string
  alt: string
  width: number
  height: number
  className?: string
}

export function CustomImage({ src, alt, width, height, className }: ImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
    />
  )
}