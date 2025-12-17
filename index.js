let canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 1920;
const GAME_HEIGHT = 1080;

console.log(GAME_WIDTH, GAME_HEIGHT);

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

let lastTimestamp = 0;
const FPS = 120;
const frameInterval = 1000 / FPS;

function resizeCanvas() {
    const scale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
    canvas.style.width = GAME_WIDTH * scale + "px";
    canvas.style.height = GAME_HEIGHT * scale + "px";
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

canvas.style.touchAction = "none";

function draw(x, y, width = 20, height = 20, sprite = null, color = "red") {
    ctx.fillStyle = color;
    ctx.strokeStyle = "blue";
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x, y, width, height);
}

function draw_background() {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function draw_tile(x, y, width = 10, height = 10, color = "yellow") {
    draw(x, y, width, height, null, color);
}

function draw_projectile(x, y, width = 10, height = 10, color = "yellow") {
    draw(x, y, width, height, null, color);
}

function pointInRect(px, py, rect) {
    return (
        px >= rect.x &&
        px <= rect.x + rect.width &&
        py >= rect.y &&
        py <= rect.y + rect.height
    );
}

function getTouchPos(touch) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;

    return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY
    };
}

let mobileInput = {
    left: false,
    right: false,
    jump: false
};

function isMobileDevice() {
    return (
        ("ontouchstart" in window || navigator.maxTouchPoints > 0) &&
        Math.min(window.innerWidth, window.innerHeight) <= 900
    );
}

canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();

    const hud = hud_mobile();

    for (const touch of e.touches) {
        const pos = getTouchPos(touch);

        if (pointInRect(pos.x, pos.y, hud.left)) {
            mobileInput.left = true;
            game_init.playerObj.x_spd = -game_init.playerObj.spd;
            game_init.playerObj.direction = -1;
        }

        if (pointInRect(pos.x, pos.y, hud.right)) {
            mobileInput.right = true;
            game_init.playerObj.x_spd = game_init.playerObj.spd;
            game_init.playerObj.direction = 1;
        }

        if (pointInRect(pos.x, pos.y, hud.jump)) {
            let can_jump = false;
            for (const w of game_init.walls) {
                if (is_colliding_future(game_init.playerObj, w, 0, game_init.playerObj.y_spd + 1)) {
                    can_jump = true;
                }
            }
            if (can_jump) {
                game_init.playerObj.y_spd -= game_init.playerObj.jump_height;
            }
        }
    }
}, { passive: false });

canvas.addEventListener("touchend", (e) => {
    if (e.touches.length === 0) {
        mobileInput.left = false;
        mobileInput.right = false;
        game_init.playerObj.x_spd = 0;
        return;
    }

    const hud = hud_mobile();
    let stillLeft = false;
    let stillRight = false;

    for (const touch of e.touches) {
        const pos = getTouchPos(touch);

        if (pointInRect(pos.x, pos.y, hud.left)) stillLeft = true;
        if (pointInRect(pos.x, pos.y, hud.right)) stillRight = true;
    }

    if (!stillLeft && !stillRight) {
        game_init.playerObj.x_spd = 0;
    }
});

function hud_mobile(){
    let hud_mobile = {
        left:{
            x: 100,
            y: canvas.height - 200,
            width: 100,
            height: 100
        },
        right:{
            x: 200,
            y: canvas.height - 200,
            width: 100,
            height: 100
        },
        jump: {
            x: canvas.width - 200,
            y: canvas.height - 200,
            width: 100,
            height: 100
        }
    }

    return hud_mobile;
}

function draw_hud_mobile(){
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    let hud_mobilel = hud_mobile();
    draw(hud_mobilel.left.x, hud_mobilel.left.y, hud_mobilel.left.width, hud_mobilel.left.height);
    draw(hud_mobilel.right.x, hud_mobilel.right.y, hud_mobilel.right.width, hud_mobilel.right.height);
    draw(hud_mobilel.jump.x, hud_mobilel.jump.y, hud_mobilel.jump.width, hud_mobilel.jump.height);

    ctx.restore();
}

function draw_text(x, y, text){
    ctx.font = "20px Arial";
    ctx.fillStyle = "white";
    ctx.fillText(text, x, y);
}

function draw_gui_text(x, y, text){
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.font = "20px Arial";
    ctx.fillStyle = "white";
    ctx.fillText(text, x, y);

    ctx.restore();
}

function is_colliding(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function is_colliding_future(a, b, dx, dy) {
    return (
        a.x + dx < b.x + b.width &&
        a.x + dx + a.width > b.x &&
        a.y + dy < b.y + b.height &&
        a.y + dy + a.height > b.y
    );
}

function game_init_config(){
    let game_init_config = {
        pause: false,
        camera_target: game_init.playerObj,
        mobile: isMobileDevice()
    }

    return game_init_config;
}

function game_init_d(episodet = episode1){
    let episode = episodet();

    game_init_config.camera_target = episode.playerObj;
    
    return episode;
}

function episode_type(episode){
    for(let i = 0; i < episode.mapObj.length; i++){
        for(let k = 0; k < episode.mapObj[i].length; k++){
            if (episode.mapObj[i][k] === 1){
                episode.walls.push(wall(k * episode.wallObj.width, i * episode.wallObj.height));
            }

            if (episode.mapObj[i][k] === 2){
                episode.enemies.push(enemy(k * episode.wallObj.width, i * episode.wallObj.height));
            }

            if (episode.mapObj[i][k] === 5){
                episode.finish_episodes.push(finish_episode(k * episode.wallObj.width, i * episode.wallObj.height));
            }
        }
    }

    return episode;
}

function episode1(){
    let episode1 = {
        playerObj: player(),
        mapObj: map1(),
        wallObj: wall(),
        walls: [],
        horizontal_projectileObj: horizontal_projectile(),
        horizontal_projectiles: [],
        enemyObj: enemy(),
        enemies: [],
        writing: writings1(),
        finish_episodeObj: finish_episode(),
        finish_episodes: []
    }

    episode1 = episode_type(episode1);

    return episode1;
}

function episode2(){
    let episode2 = {
        playerObj: player(),
        mapObj: map2(),
        wallObj: wall(),
        walls: [],
        horizontal_projectileObj: horizontal_projectile(),
        horizontal_projectiles: [],
        enemyObj: enemy(),
        enemies: [],
        writing: writings2(),
        finish_episodeObj: finish_episode(),
        finish_episodes: []
    }

    episode2 = episode_type(episode2);

    return episode2;
}

function episode3(){
    let episode3 = {
        playerObj: player(),
        mapObj: map3(),
        wallObj: wall(),
        walls: [],
        horizontal_projectileObj: horizontal_projectile(),
        horizontal_projectiles: [],
        enemyObj: enemy(),
        enemies: [],
        writing: writings3(),
        finish_episodeObj: finish_episode(),
        finish_episodes: []
    }

    episode3 = episode_type(episode3);

    return episode3;
}

function wall(x = 0, y = 0, width = 64, height = 64, color = "yellow"){
    let wall = {
        x: x,
        y: y,
        width: width,
        height: height,
        color: "white"
    }
    return wall;
}

function finish_episode(x = 0, y = 0, width = 64, height = 64, color = "orange"){
    let finish_episode = {
        x: x,
        y: y,
        width: width,
        height: height,
        color: color
    }
    return finish_episode;
}

function writings1(){
    let writings1 = [
        [-400, 550, "pressione F para full screen"],
        [100, 550, "use as setinhas para se mover"],
        [140, 580, "<   -   >"],
        [650, 550, "espaço para pular"],
        [900, 550, "oi"],
        [1200, 550, "oi"],
        [1300, 750, "oi"],
        [1400, 650, "oi"]
    ]

    let result = []

    for(item of writings1){
        result.push({
            x: item[0],
            y: item[1],
            text: item[2]
        });
    }

    return result;
}

function map1(){
    let map = [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
        [1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,5],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1],
    ];
    return map;
}

function writings2(){
    let writings2 = [
        [100, 350, "episode 2"],
        [650, 350, "estranho"],
    ]

    let result = []

    for(item of writings2){
        result.push({
            x: item[0],
            y: item[1],
            text: item[2]
        });
    }

    return result;
}

function map2(){
    let map = [
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1],
    ];
    return map;
}

function writings3(){
    let writings3 = [
        [100, 350, "episode 3"],
        [650, 350, "legal"],
    ]

    let result = []

    for(item of writings3){
        result.push({
            x: item[0],
            y: item[1],
            text: item[2]
        });
    }

    return result;
}

function map3(){
    let map = [
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1],
    ];
    return map;
}

function cameraFollow(player) {
    let zoom = 1;
    const viewWidth = GAME_WIDTH / zoom;
    const viewHeight = GAME_HEIGHT / zoom;

    const camX = player.x + player.width / 2 - viewWidth / 2;
    const camY = player.y + player.height / 2 - viewHeight / 2;

    ctx.setTransform(
        zoom, 0,
        0, zoom,
        -camX * zoom,
        -camY * zoom
    );
}

function resetCamera() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function horizontal_projectile(x = 0, y = 0, width = 10, height = 10, color = "green", direction = 1){
    let horizontal_projectile = {
        x: x,
        y: y,
        width: 10,
        height: 10,
        color: "green",
        spd: 2,
        direction: direction,
        update: function(){
            this.x += this.spd * this.direction;
        }
    }
    return horizontal_projectile;
}

function enemy(x = 90, y = 90) {
    let enemy = {
        x: x,
        y: y,
        spd: 4,
        x_spd: 0,
        y_spd: 0,
        width: 64,
        height: 64,
        grv: 1,
        direction: 1,
        color: "red",
        update: function(){

        }
    };
    return enemy;
}

function player() {
    let player = {
        x: 90,
        y: 90,
        spd: 8,
        x_spd: 0,
        y_spd: 0,
        width: 20,
        height: 20,
        grv: 1,
        jump_height: 24,
        can_shoot: true,
        direction: 1,
        color: "yellow"
    };
    return player;
}

var game_init = game_init_d();
var game_init_config = game_init_config();

document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") game_init.playerObj.x_spd = -game_init.playerObj.spd;
    if (e.key === "ArrowRight") game_init.playerObj.x_spd = game_init.playerObj.spd;
    
    if(game_init.playerObj.x_spd)
        game_init.playerObj.direction = Math.sign(game_init.playerObj.x_spd);

    if (e.key === "a" && game_init.playerObj.can_shoot){
        game_init.playerObj.can_shoot = false;
        game_init.horizontal_projectiles.push(horizontal_projectile(game_init.playerObj.x, game_init.playerObj.y, null, null, null, game_init.playerObj.direction));
    }

    let can_jump = false;
    for (const w of game_init.walls) {
        if (is_colliding_future(game_init.playerObj, w, 0, game_init.playerObj.y_spd + 1)) {
            can_jump = true;
        }
    }
    if(can_jump)
        if (e.key === " ") game_init.playerObj.y_spd -= game_init.playerObj.jump_height;
});

document.addEventListener("keyup", (e) => {
    if (e.key === "f") {
        e.preventDefault();

        if (!document.fullscreenElement) {
            canvas.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }

    if (e.key === "ArrowLeft") game_init.playerObj.x_spd = 0;
    if (e.key === "ArrowRight") game_init.playerObj.x_spd = 0;
    if (e.key === "a") game_init.playerObj.can_shoot = true;
    if (e.key === "s"){
        game_init_config.pause = !game_init_config.pause;
        gameLoop(0);
    }
    if (e.key === "l") game_init_config.camera_target = game_init.finish_episodes[0];
    //if (e.key === " ") game_init.playerObj.y_spd = 0;
});

function gameLoop(timestamp) {
    if(game_init_config.pause) return null;

    if (timestamp - lastTimestamp < frameInterval) {
        requestAnimationFrame(gameLoop);
        return;
    }
    lastTimestamp = timestamp;

    game_init.playerObj.y_spd += game_init.playerObj.grv;

    for (const w of game_init.walls) {
        if (is_colliding_future(game_init.playerObj, w, game_init.playerObj.x_spd, 0)) {
            game_init.playerObj.x_spd = 0;
        }

        if (is_colliding_future(game_init.playerObj, w, 0, game_init.playerObj.y_spd)) {
            game_init.playerObj.y_spd = 0;
        }
    }

    game_init.playerObj.x += game_init.playerObj.x_spd;
    game_init.playerObj.y += game_init.playerObj.y_spd;
    
    resetCamera();
    draw_background();
    cameraFollow(game_init_config.camera_target);

    for(item of game_init.walls){
        draw_tile(item.x, item.y, item.width, item.height, item.color);
    }
    for(item of game_init.horizontal_projectiles){
        item.update();
        draw_projectile(item.x, item.y, item.width, item.height, item.color);
        for (const w of game_init.walls) {
            if(is_colliding_future(item, w, 0, 0)){
                const index = game_init.horizontal_projectiles.indexOf(item);
                if (index !== -1) {
                    game_init.horizontal_projectiles.splice(index, 1);
                }
                break;
            }
        }
    }
    for(item of game_init.enemies){
        let index = game_init.enemies.indexOf(item);
        game_init.enemies[index].y_spd += item.grv;

        for (const w of game_init.walls) {
            if(is_colliding_future(item, w, 0, game_init.enemies[index].y_spd)){
                game_init.enemies[index].y_spd = 0;
            }
        }

        game_init.enemies[index].x += game_init.enemies[index].x_spd;
        game_init.enemies[index].y += game_init.enemies[index].y_spd;
        draw(item.x, item.y, item.width, item.height, null, item.color);

        for (const p of game_init.horizontal_projectiles) {
            if(is_colliding_future(item, p, 0, 0)){
                const index = game_init.enemies.indexOf(item);
                if (index !== -1) {
                    game_init.enemies.splice(index, 1);
                }
                break;
            }
        }
    }
    for(item of game_init.finish_episodes){
        draw_tile(item.x, item.y, item.width, item.height, item.color);
        if(is_colliding_future(item, game_init.playerObj, 0, 0)){
            game_init = game_init_d(episode3);
        }
    }
    
    draw(game_init.playerObj.x, game_init.playerObj.y, game_init.playerObj.width, game_init.playerObj.height, null, game_init.playerObj.color);

    for(item of game_init.writing){
        draw_text(item.x, item.y, item.text);
    }

    draw_text(game_init.playerObj.x - 2, game_init.playerObj.y - 4, "wellyngton");

    if(game_init_config.mobile) draw_hud_mobile();

    draw_gui_text(10,20, GAME_WIDTH + "x" + GAME_HEIGHT);

    requestAnimationFrame(gameLoop);
}

gameLoop(0);
