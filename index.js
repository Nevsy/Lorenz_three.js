import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const sizes = {
	width: window.innerWidth,
	height: window.innerHeight
}

// init scene
const scene = new THREE.Scene();

// EARTH STUFF
const parentGroup = new THREE.Group();
scene.add(parentGroup);


// LIGHTS
// (not necessary here, all materials are basic)
// const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444);
// scene.add(hemiLight)

// const dirLight = new THREE.DirectionalLight(0xffffff);
// sunLight.position.set(-2, 0, 1.5)
// scene.add(sunLight)

/* * * * * * * * */
/*   ANIMATION   */
/* * * * * * * * */

function addPoint(position) {
	const satMesh = new THREE.Mesh( satGeo , satMat );
	satMesh.position.set(...position);
	satGroup.add(satMesh);

	satellites.push(new Satellite(satMesh, velocity))
}


/* * * * * * * * */
/*  SETUP STUFF  */
/* * * * * * * * */

// renderer
const renderer = new THREE.WebGLRenderer( { antialias: true } ); // canvas is automatically being added, could also be a param { antialias: true, canvas: document.getEleme... }
renderer.setSize( sizes.width, sizes.height );
document.body.appendChild( renderer.domElement );
renderer.setAnimationLoop( animate );

// camera
const camera = new THREE.PerspectiveCamera( 70, sizes.width / sizes.height, 0.1, 1000 ); // FOV, Aspect ratio
camera.position.z = 100;
scene.add(camera)

const controls = new OrbitControls( camera, renderer.domElement );
controls.enableDamping = true;
controls.dampingFactor = .03;

/* * * * * * * * */
/*  ANIM. STUFF  */
/* * * * * * * * */

let points, geometry, splineObject, curve;
//const material = new THREE.LineBasicMaterial( { color: 0x770f9f } );
const material = new THREE.LineBasicMaterial( { vertexColors: true } );

const cursorGeo = new THREE.IcosahedronGeometry(.5, 3)
const cursorMat = new THREE.MeshBasicMaterial( { color: 0xdd5050 });
const cursor = new THREE.Mesh(cursorGeo, cursorMat);

// initial conditions
let x = 1, y = 1, z = 1;
let pointList = [new THREE.Vector3(x, y, z)];
let last_x, last_y, last_z, new_x, new_y, new_z;
let lastPoint, newPoint

async function animate( time ) {
	// add new point
	lastPoint = pointList[pointList.length - 1];
	[last_x, last_y, last_z] = lastPoint.toArray();
	newPoint = getNewPoint(
		t,
		last_x, last_y, last_z,
		dt, sigma, rho, beta
	);
	pointList.push(newPoint);
	[new_x, new_y, new_z] = newPoint.toArray();
	if (pointList.length > 1000) pointList.splice(0, 1);
	t += dt;
	
	// interpolate new points using a spline
	curve = new THREE.CatmullRomCurve3( pointList );
	points = curve.getPoints( 5000 );
	geometry = new THREE.BufferGeometry().setFromPoints( points );
	
	const colors = [];
	const color = new THREE.Color();
	for (let i = 0; i < points.length; i++) {
		// progress from 0 → 1 along the curve
		const hue = i / points.length;

		// vary hue over time
		color.setHSL((.5 + hue * .3	) % 1.0, 1.0, 0.5);

		colors.push(color.r, color.g, color.b);
	}
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
	splineObject = new THREE.Line( geometry, material );
	

	// cursor movement
	cursor.position.set(new_x, new_y, new_z);
	
	parentGroup.clear();
	parentGroup.add(splineObject);
	parentGroup.add(cursor)
	parentGroup.rotation.y = time / 7000;
	
	renderer.render( scene, camera );
	controls.update();
}

// lorentz attractor parameter
let sigma = 10, rho = 28, beta = 8/3;
let t = 0, dt = 0.015;

// variable initialization
let f1x, f1y, f1z, f2x, f2y, f2z, f3x, f3y, f3z, f4x, f4y, f4z;
let k1x, k1y, k1z, k2x, k2y, k2z, k3x, k3y, k3z, k4x, k4y, k4z;
let dxdt, dydt, dzdt;

// compute lorenz functions
function lorenz(t, x, y, z, sigma, rho, beta) {
    dxdt = sigma * (y - x)
    dydt = x * (rho - z) - y
    dzdt = x*y - beta*z
    return [dxdt, dydt, dzdt]
}

// Runge-Kutta of order 4 applied to the lorenz attractor
function getNewPoint(t, x, y, z, dt, sigma, rho, beta) {
    [f1x, f1y, f1z] = lorenz(t, x, y, z, sigma, rho, beta);
    
    k1x = dt * f1x;
    k1y = dt * f1y;
    k1z = dt * f1z;
    
    [f2x, f2y, f2z] = lorenz(t + 0.5*dt, x + 0.5*k1x, y + 0.5*k1y, z + 0.5*k1z, sigma, rho, beta);

    k2x = dt * f2x;
    k2y = dt * f2y;
    k2z = dt * f2z;

    [f3x, f3y, f3z] = lorenz(t + 0.5*dt, x + 0.5*k2x, y + 0.5*k2y, z + 0.5*k2z, sigma, rho, beta);

    k3x = dt * f3x;
    k3y = dt * f3y;
    k3z = dt * f3z;

    [f4x, f4y, f4z] = lorenz(t + dt, x + k3x, y + k3y, z + k3z, sigma, rho, beta);

    k4x = dt * f4x;
    k4y = dt * f4y;
    k4z = dt * f4z;

    x += (k1x + 2*k2x + 2*k3x + k4x) / 6.0;
    y += (k1y + 2*k2y + 2*k3y + k4y) / 6.0;
    z += (k1z + 2*k2z + 2*k3z + k4z) / 6.0;

	return new THREE.Vector3(x, y, z)
}