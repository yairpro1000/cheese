import { MapPin } from 'lucide-react'
import logo from '../assets/imgs/cheese-color-logo-only.png'
import blausee from '../assets/imgs/me_blausee.jpeg'

export function AboutUs() {
    return (
        <article className="about-cheese">
            <header>
                <img src={logo} alt="" />
                <h1>Cheese</h1>
            </header>

            <div className="about-project">
                <p>I built Cheese as my final project at Coding Academy. It’s a place to share photos and videos, follow friends, and catch up in the comments.</p>
                <p>I named it Cheese for that familiar “Say cheese!” just before the camera clicks. The name is also a little tribute to Switzerland, a country I love and now call home.</p>
            </div>

            <figure>
                <img src={blausee} alt="Yair at Lake Blausee in Switzerland" width="954" height="1176" />
                <figcaption><MapPin size={15} aria-hidden="true" /> Blausee, Switzerland</figcaption>
            </figure>

            <section>
                <h2>Hi, I’m Yair.</h2>
                <p>That’s me at Blausee. Lately, my real Instagram feed is almost entirely Swiss mountains and lakes. Every time I think I’ve taken enough lake photos, I find another shade of blue.</p>
            </section>
        </article>
    )
}
