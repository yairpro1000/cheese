import { eventBus } from '../services/event-bus.service'
import { useState, useEffect, useRef } from 'react'

export function UserMsg() {
    const [msg, setMsg] = useState(null)
    const timeoutIdRef = useRef()

    useEffect(() => {
        const unsubscribe = eventBus.on('show-msg', msg => {
            setMsg(msg)
            clearTimeout(timeoutIdRef.current)
            timeoutIdRef.current = setTimeout(closeMsg, 3000)
        })

        return () => {
            unsubscribe()
            clearTimeout(timeoutIdRef.current)
        }
    }, [])

    function closeMsg() {
        setMsg(null)
    }

    function msgClass() {
        return msg ? 'visible' : ''
    }
    return (
        <section className={`user-msg ${msg?.type} ${msgClass()}`}>
            <button onClick={closeMsg}>x</button>
            {msg?.txt}
        </section>
    )
}
