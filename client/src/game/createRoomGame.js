import Phaser from 'phaser'

// Game size. Draw 16x16 pixel art and show it at 2x (32x32) so text stays readable.
export const WIDTH = 640
export const HEIGHT = 360
const WALL_HEIGHT = 110
const SPEED = 160
const REACH = 18 // how close (in px) the pet must be to use a piece of furniture
const COOLDOWN_MS = 600

// Furniture in the room. x/y is the center; w/h is the size of the solid box.
// Pressing E next to one calls onInteract(key). Swap the colored boxes for sprites later.
export const FURNITURE = [
  { key: 'fridge', emoji: '🧊', label: 'Fridge', prompt: 'E: grab a snack', x: 60, y: 120, w: 54, h: 84, color: 0xdfe8ef },
  { key: 'stove', emoji: '🍳', label: 'Stove', prompt: 'E: cook', x: 130, y: 135, w: 54, h: 54, color: 0x8a8f99 },
  { key: 'sink', emoji: '🚰', label: 'Sink', prompt: 'E: wash up', x: 200, y: 135, w: 54, h: 54, color: 0xb7c9d6 },
  { key: 'sofa', emoji: '🛋️', label: 'Sofa', prompt: 'E: watch TV', x: 360, y: 200, w: 120, h: 46, color: 0xc0686b },
  { key: 'bed', emoji: '🛏️', label: 'Bed', prompt: 'E: take a nap', x: 570, y: 170, w: 86, h: 120, color: 0x7d8fd1 }
]

const FLOOR_COLORS = { wood: 0xc89f6e, carpet: 0xb9a3c9, tile: 0xd9dde3 }

function toColor(hex, fallback) {
  try {
    return Phaser.Display.Color.HexStringToColor(hex).color
  } catch {
    return fallback
  }
}

class RoomScene extends Phaser.Scene {
  constructor(options) {
    super('room')
    this.options = options
    this.lastUse = 0
    this.nearby = null
  }

  preload() {
    this.load.setCORS('anonymous')
    if (this.options.spriteUrl) this.load.image('pet', this.options.spriteUrl)
  }

  create() {
    const { room, night } = this.options
    this.drawRoom(room)

    // Solid furniture the pet bumps into
    this.solids = this.physics.add.staticGroup()
    for (const item of FURNITURE) {
      const box = this.add.rectangle(item.x, item.y, item.w, item.h, item.color).setStrokeStyle(2, 0x3b2f2f)
      this.solids.add(box)
      this.add.text(item.x, item.y, item.emoji, { fontSize: '28px' }).setOrigin(0.5)
      item.bounds = box.getBounds()
    }

    this.createPet()
    this.physics.add.collider(this.pet, this.solids)
    // The pet can walk up to the bottom of the wall but not into it
    this.physics.world.setBounds(0, WALL_HEIGHT - 30, WIDTH, HEIGHT - WALL_HEIGHT + 30)
    this.pet.body.setCollideWorldBounds(true)

    this.prompt = this.add
      .text(0, 0, '', { fontSize: '14px', color: '#fff', backgroundColor: '#000a', padding: { x: 6, y: 3 } })
      .setOrigin(0.5, 1)
      .setDepth(10)
      .setVisible(false)

    if (night) this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x101040, 0.3).setDepth(5)

    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,E,SPACE')
  }

  drawRoom(room) {
    const g = this.add.graphics()
    g.fillStyle(toColor(room.wall_color, 0xf4e3c1)).fillRect(0, 0, WIDTH, WALL_HEIGHT)
    g.fillStyle(FLOOR_COLORS[room.floor] ?? FLOOR_COLORS.wood).fillRect(0, WALL_HEIGHT, WIDTH, HEIGHT - WALL_HEIGHT)
    // Floor grid, so the floor reads like tiles
    g.lineStyle(1, 0x000000, 0.08)
    for (let x = 0; x <= WIDTH; x += 32) g.lineBetween(x, WALL_HEIGHT, x, HEIGHT)
    for (let y = WALL_HEIGHT; y <= HEIGHT; y += 32) g.lineBetween(0, y, WIDTH, y)
    g.fillStyle(0x000000, 0.15).fillRect(0, WALL_HEIGHT - 4, WIDTH, 4)
  }

  createPet() {
    const startX = WIDTH / 2
    const startY = HEIGHT - 60
    if (this.textures.exists('pet')) {
      this.pet = this.physics.add.image(startX, startY, 'pet')
      const { width, height } = this.pet
      this.pet.setScale(72 / Math.max(width, height))
      // Only the feet collide, so the pet can stand "in front of" furniture
      this.pet.body.setSize(width * 0.4, height * 0.2).setOffset(width * 0.3, height * 0.7)
    } else {
      // Placeholder if the sprite can't load
      const g = this.make.graphics({ x: 0, y: 0 }, false)
      g.fillStyle(0xffcc66).fillCircle(16, 16, 16)
      g.generateTexture('pet-fallback', 32, 32)
      g.destroy()
      this.pet = this.physics.add.image(startX, startY, 'pet-fallback')
    }
    this.pet.setDepth(4)
  }

  update(time) {
    const k = this.keys
    const dx = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0)
    const dy = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0)
    const velocity = new Phaser.Math.Vector2(dx, dy).normalize().scale(SPEED)
    this.pet.body.setVelocity(velocity.x, velocity.y)
    // PokeAPI sprites face left, so flip when walking right
    if (dx) this.pet.setFlipX(dx > 0)
    // Draw lower things in front of higher things
    this.pet.setDepth(this.pet.y > 200 ? 6 : 4)

    this.nearby = this.findNearby()
    if (this.nearby) {
      this.prompt.setText(this.nearby.prompt).setPosition(this.nearby.x, this.nearby.bounds.top - 4).setVisible(true)
    } else {
      this.prompt.setVisible(false)
    }

    const pressed = Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE)
    if (pressed && this.nearby && time - this.lastUse > COOLDOWN_MS) {
      this.lastUse = time
      this.tweens.add({ targets: this.pet, y: this.pet.y - 10, duration: 120, yoyo: true })
      this.options.onInteract?.(this.nearby.key)
    }
  }

  findNearby() {
    const feet = this.pet.body
    const petBox = new Phaser.Geom.Rectangle(feet.x, feet.y, feet.width, feet.height)
    return FURNITURE.find((item) => {
      const reach = Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(item.bounds), REACH, REACH)
      return Phaser.Geom.Rectangle.Overlaps(reach, petBox)
    }) ?? null
  }
}

// Creates the game inside `host`. Keys only work while `host` has focus,
// so typing in forms elsewhere on the page doesn't move the pet.
export function createRoomGame(host, options) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    backgroundColor: '#000000',
    pixelArt: true,
    physics: { default: 'arcade', arcade: { debug: false } },
    input: { keyboard: { target: host } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: WIDTH, height: HEIGHT },
    scene: new RoomScene(options)
  })
}
