import { useId } from 'react'
import { Heart } from 'lucide-react'

export function AnimatedHeart() {
    const gradientId = useId()

    return (
        <Heart
            className="animated-heart"
            fill={`url(#${gradientId})`}
            stroke="none"
            aria-hidden="true"
        >
            <defs>
                <linearGradient
                    id={gradientId}
                    x1="0%"
                    y1="100%"
                    x2="100%"
                    y2="0%"
                >
                    <stop offset="0%" stopColor="#ff3040" />
                    <stop offset="50%" stopColor="#ff0169" />
                    <stop offset="100%" stopColor="#a600ff" />
                </linearGradient>
            </defs>
        </Heart>
    )
}