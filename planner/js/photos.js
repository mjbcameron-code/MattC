// The landing page's photos. h: hue of the accent, g: hue of the dark glass (both oklch degrees), at: which part to keep when cropped.
const PHOTOS = [
  { f: 'haukland', place: 'Haukland Beach', land: 'Lofoten, Norway', by: 'Michele Agostini', lic: 'BY-SA 2.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 75, g: 235, at: '50% 60%' },
  { f: 'fuji', place: 'Mount Fuji', land: 'Japan', by: 'Romain Guy', lic: 'CC0', url: 'https://commons.wikimedia.org/wiki/File:Mount_Fuji_at_sunset,_March_2025.jpg', h: 45, g: 275, at: '50% 50%' },
  { f: 'yosemite', place: 'Yosemite Valley', land: 'California, USA', by: 'Aniket Deole', lic: 'Unsplash', url: 'https://unsplash.com/photos/M6XC789HLe8', h: 60, g: 230, at: '50% 40%' },
  { f: 'wanaka', place: 'Lake Wānaka', land: 'New Zealand', by: 'Stephane Pakula', lic: 'BY-SA 2.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 40, g: 285, at: '30% 50%' },
  { f: 'yala', place: 'Mount Yala', land: 'Sichuan, China', by: 'Geza Radics', lic: 'CC0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 80, g: 75, at: '50% 50%' },
  { f: 'uyuni', place: 'Salar de Uyuni', land: 'Bolivia', by: 'Diego Delso', lic: 'BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Salar_de_Uyuni,_Bolivia,_2016-02-04,_DD_10-12_HDR.JPG', h: 58, g: 310, at: '50% 50%' },
  { f: 'voss', place: 'A fjord near Voss', land: 'Norway', by: 'fortuneblues', lic: 'CC0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 220, g: 250, at: '60% 50%' },
  { f: 'haouaria', place: 'El Haouaria caves', land: 'Tunisia', by: 'Nusi Nusi', lic: 'BY-SA 2.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 60, g: 35, at: '50% 50%' },
  { f: 'kanchenjunga', place: 'Kangchenjunga', land: 'The Himalaya', by: 'Pushkar Deshpande', lic: 'BY 4.0', url: 'https://launchpad.net/ubuntu/+source/xubuntu-community-artwork', h: 230, g: 255, at: '50% 40%' },
  { f: 'sydney', place: 'Ross Jones rockpool', land: 'Sydney, Australia', by: 'Chris Carignan', lic: 'BY-SA 2.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 85, g: 200, at: '50% 50%' },
  { f: 'drangarnir', place: 'Drangarnir', land: 'Faroe Islands', by: 'Brendon Porter and Ryan Gorley', lic: 'BY-SA 4.0', url: 'https://github.com/elementary/wallpapers', h: 215, g: 240, at: '35% 50%' },
  { f: 'kamikochi', place: 'Kamikōchi', land: 'Japan', by: 'mendhak', lic: 'BY-SA 2.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 70, g: 210, at: '60% 50%' },
  { f: 'antelope', place: 'Antelope Canyon', land: 'Arizona, USA', by: 'Ashim D\'Silva', lic: 'CC0', url: 'https://unsplash.com/photos/WeYamle9fDM', h: 55, g: 320, at: '60% 50%' },
  { f: 'obersee', place: 'The Obersee', land: 'Bavaria, Germany', by: 'Uday Nakade', lic: 'BY-SA 4.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 125, g: 165, at: '50% 50%' },
  { f: 'halifax', place: 'Halifax at sunset', land: 'Nova Scotia, Canada', by: 'Vlad Drobinin', lic: 'BY-SA 2.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 15, g: 280, at: '60% 50%' },
  { f: 'sochi', place: 'Krasnaya Polyana', land: 'The Caucasus, Russia', by: 'Alexander Lyubavin', lic: 'BY-SA 4.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-gnome-wallpapers', h: 45, g: 240, at: '50% 50%' },
  { f: 'staniel', place: 'Staniel Cay', land: 'The Bahamas', by: 'Joseph Bylund', lic: 'BY-SA 4.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 85, g: 245, at: '50% 50%' },
  { f: 'dolomites', place: 'The Dolomites near Canazei', land: 'Italy', by: 'Unsplash contributor', lic: 'CC0', url: 'https://unsplash.com/photos/yrwpJwDNSHE', h: 65, g: 50, at: '50% 40%' },
  { f: 'planica', place: 'Snow above Planica', land: 'Slovenia', by: 'Jan Makovecki', lic: 'BY-SA 4.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-gnome-wallpapers', h: 300, g: 290, at: '50% 50%' },
  { f: 'lugano', place: 'Lake Lugano', land: 'Switzerland', by: 'Alexey Kulik', lic: 'BY-SA 4.0', url: 'https://launchpad.net/ubuntu/+source/ubuntu-wallpapers', h: 70, g: 250, at: '60% 50%' },
  { f: 'half-dome', place: 'Half Dome by starlight', land: 'California, USA', by: 'Pexels contributor', lic: 'Pexels', url: 'https://www.pexels.com/photo/photo-of-snow-capped-mountain-during-evening-2440024/', h: 30, g: 220, at: '55% 50%' },
];
const LICENCES = { CC0: 'https://creativecommons.org/publicdomain/zero/1.0/', Unsplash: 'https://unsplash.com/license', Pexels: 'https://www.pexels.com/license/' };
const Photo = {
  // Settings: 'day' (default), 'hour', 'stay' or 'off'. "Next photo" moves the whole run on.
  now() {
    const how = cfg().photo || 'day'; if (how === 'off') return null;
    const t = new Date(), n = how === 'stay' ? 0 : Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) * (how === 'hour' ? 24 : 1) + (how === 'hour' ? t.getHours() : 0), L = PHOTOS.length;
    return PHOTOS[(((n + (cfg().photoSkip || 0)) % L) + L) % L];
  },
  html: p => `<img data-k="${p.f}" src="photos/${p.f}.webp" alt="" style="object-position:${p.at}"><div class="veil"></div>`,
  credit: p => `<footer class="credit"><button data-a="photoNext" aria-label="Next photo" title="Next photo">${I(IC.next, 18)}</button><span><b>${esc(p.place)}</b>, ${esc(p.land)}<small><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.by)}</a> · <a href="${LICENCES[p.lic] || `https://creativecommons.org/licenses/${p.lic.toLowerCase().replace(' ', '/')}/`}" target="_blank" rel="noopener" title="Resized from the original">${p.lic[0] === 'B' ? 'CC ' : ''}${esc(p.lic)}</a></small></span></footer>`,
};
