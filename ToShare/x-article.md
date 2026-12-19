TITLE: How I'd build an electronics homelab from scratch
COVER: images/00-cover.png

You don't need a lab to get into electronics. You need a desk where you can leave a half-finished circuit overnight.

That's the real difference a homelab makes. When everything is already plugged in, "ten minutes after dinner" actually turns into progress.

Here's how I'd set one up today: what to buy first, what can wait, and what to build once it's ready. (Some product links below are affiliate links, more on that at the end.)

## Set up the desk first

Before buying anything, split the desk into four zones: development (laptop, boards), prototyping (breadboards, parts), measurement (meter, scope, supply) and storage.

Storage sounds boring until you've spent 20 minutes hunting for a resistor you *know* you own. Label the drawers.

IMAGE: images/01-workspace-zones.png

## Raspberry Pi 5

A full Linux computer the size of a credit card. Great for Python hardware projects, small servers, automation and anything that collects data on your network.

Use a proper 27 W USB-C supply. On a weaker one the Pi limits power to its USB ports, and you'll chase problems that aren't in your code.

The kit I'd get: [peterishak.dev/picks/raspberry-pi-5-kit](https://peterishak.dev/picks/raspberry-pi-5-kit/)

IMAGE: images/photos/photo-raspberry-pi-5.jpg

## Arduino Starter Kit

The easiest way into microcontrollers. The official kit comes with an Uno, a box of parts and a project book.

Write code, upload, watch what happens, change one thing. That short loop is how hardware finally clicks.

[peterishak.dev/picks/arduino-starter-kit](https://peterishak.dev/picks/arduino-starter-kit/)

IMAGE: images/photos/photo-arduino-uno.jpg

## Oscilloscope

A multimeter gives you one number. A scope shows you how a signal changes over time, and that's usually where the bug is.

Put a 50% PWM signal on a meter and it reads 2.5 V. The pin is never actually at 2.5 V. It's switching between 0 and 5 V about 490 times a second.

My pick is the Siglent SDS1202X-E: 200 MHz, two channels, and on-screen decoding for I2C, SPI and UART. You won't need it on day one. You'll know when you do.

[peterishak.dev/picks/oscilloscope](https://peterishak.dev/picks/oscilloscope/)

IMAGE: images/02-multimeter-vs-scope.png

## Bench power supply

A bench supply lets you set the voltage and, more importantly, a current limit. Set it low before powering a new circuit, so a wiring mistake hits the limit instead of cooking your parts. It reduces damage, it doesn't make a bad connection safe.

The Jesverty SPS-3010 (0 to 30 V, 0 to 10 A) is the one on my list.

[peterishak.dev/picks/bench-power-supply](https://peterishak.dev/picks/bench-power-supply/)

IMAGE: images/photos/photo-bench-power-supply.jpg

## Sensors and the small stuff

The KEYESTUDIO 37-in-1 sensor kit covers temperature, humidity, light, sound, motion and distance for not much money: [peterishak.dev/picks/sensor-kit](https://peterishak.dev/picks/sensor-kit/)

Then the basics: breadboards, jumper wires, resistors, capacitors, LEDs, transistors, a multimeter, flush cutters and small screwdrivers. Boring, and used constantly. Buy more jumper wires than you think you need.

## Software

- **Arduino IDE** for writing and uploading code: [arduino.cc/en/software](https://www.arduino.cc/en/software)
- **KiCad** for schematics and PCB design: [kicad.org](https://www.kicad.org/)
- **VS Code + PlatformIO** for when the Arduino IDE starts to feel small: [platformio.org](https://platformio.org/)
- **PulseView** for decoding signals from a cheap logic analyzer: [sigrok.org/wiki/PulseView](https://sigrok.org/wiki/PulseView)

## Put it together

A good first system: a sensor read by an Arduino, sent over USB to a Pi, stored, and shown on a small web dashboard. When the numbers look wrong, a scope or logic analyzer on the bus tells you whether it's the wiring, the timing or your code.

Other good first projects: an automatic night light (light sensor and an LED), PWM on a scope (change the duty cycle and watch the waveform follow), and a multi-sensor dashboard you'll end up checking every morning.

IMAGE: images/04-temperature-monitor-flow.png

## Safety

- Check polarity and voltage ratings before powering anything.
- Set a current limit, and disconnect power before rewiring.
- Ventilate when soldering.
- Leave mains voltage alone unless you're trained for it.
- Know where your scope's ground clip goes. On most bench scopes it's tied to earth, so clipping it to the wrong point makes a short circuit through the scope.

## How I'd start

**Stage 1:** a Pi or Arduino, a breadboard, jumper wires, a sensor kit and a multimeter.

**Stage 2:** a bench supply, an oscilloscope and proper part storage.

**Stage 3:** a logic analyzer, a soldering station and your own PCBs.

Upgrade when a project actually needs it, not before.

IMAGE: images/05-three-stage-roadmap.png

## Last thing

You don't need a perfect lab. You need somewhere to build.

Everything I mentioned is on my picks page: [peterishak.dev/picks](https://peterishak.dev/picks/). Some are affiliate links, so if you buy through them I may earn a small commission at no extra cost to you.

*Photos via Wikimedia Commons: Raspberry Pi 5 by SimonWaldherr (CC BY 4.0), Arduino by Ville Säävuori (CC BY-SA 2.0), bench supply by Derrick Parker (CC0).*
