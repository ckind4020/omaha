// Omaha street grid. Coordinates are in real miles from 72nd & Dodge
// (x = miles east, y = miles north), squeezed so one map mile = S metres.
const S = 1000;

const ROAD_DEFS = [
  // name, lanes each way, points [x,y], options. Traced from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
  // cut: a real cut-through that the GPS keeps quiet about
  ['Dodge St', 3, [[-8.505, .234], [-6.366, .236], [-5.727, .246], [-4.388, .244], [-4.128, .255], [-3.989, .246], [-3.809, .244], [-2.75, .257], [-1.571, .258], [-1.444, .243], [-1.327, .239], [-1.285, .217], [-1.23, .176], [-1.183, .167], [-1.113, .171], [-1.081, .162], [-1.05, .146], [-.944, .121], [-.819, .057], [-.745, .027], [-.687, .013], [-.608, .004], [.825, .001], [1.136, -.006], [1.996, -0], [2.895, -.004], [3.094, .004], [3.357, -.005], [3.434, .004], [3.713, .005], [4.913, -.002]]],
  ['Pacific St', 2, [[-7.972, -.769], [-6.713, -.766], [-6.561, -.773], [-6.201, -.772], [-6.025, -.776], [-5.206, -.772], [-5.009, -.776], [-4.063, -.771], [-3.807, -.762], [-3.108, -.764], [-2.049, -.754], [-.21, -.754], [.127, -.75], [.681, -.757], [2.5, -.755]]],
  ['Center St', 2, [[-8.619, -1.759], [-7.02, -1.773], [-6.94, -1.778], [-6.844, -1.792], [-6.79, -1.789], [-6.66, -1.772], [-6.034, -1.776], [-5.323, -1.77], [-5.152, -1.776], [-4.812, -1.774], [-4.64, -1.768], [-3.94, -1.768], [-3.281, -1.758], [-3.081, -1.757], [-2.913, -1.763], [-2.273, -1.761], [-2.118, -1.767], [-1.948, -1.796], [-1.854, -1.803], [-1.761, -1.795], [-1.588, -1.762], [-1.488, -1.754], [-1.089, -1.752], [-.914, -1.76], [-.237, -1.758], [-.122, -1.744], [.17, -1.683], [.263, -1.647], [.473, -1.538], [.545, -1.516], [.602, -1.51], [.787, -1.506], [1.143, -1.506], [1.221, -1.497], [1.257, -1.485], [1.307, -1.455], [1.426, -1.349], [1.509, -1.286], [1.537, -1.272], [1.818, -1.255], [2.637, -1.255], [2.811, -1.25], [3.203, -1.256], [3.28, -1.253], [3.294, -1.247]]],
  ['Leavenworth St', 2, [[.999, -.502], [1.215, -.506], [2.156, -.502], [4.408, -.504], [4.909, -.511]]],
  ['Farnam St', 2, [[1.336, -.13], [2.914, -.133], [3.046, -.128], [3.24, -.138], [4.839, -.147], [4.897, -.145], [4.913, -.14]], { rails: [2.6, 4.95] }],
  ['Howard St', 1, [[4.49, -.289], [4.837, -.293], [4.896, -.291], [4.911, -.285]], { brick: 1 }],
  ['Cuming St', 2, [[2.172, .572], [3.33, .575], [3.56, .567], [3.679, .57], [4.518, .57], [4.617, .574]]],
  ['NW Radial Hwy', 2, [[2.17, .57], [2.125, .703], [2.093, .839], [2.081, .999], [2.078, 1.319], [2.063, 1.397], [2.033, 1.445], [2.007, 1.472], [1.962, 1.494], [1.928, 1.5], [1.792, 1.501], [1.738, 1.516], [1.706, 1.536], [1.597, 1.623], [1.536, 1.675], [1.486, 1.727], [1.442, 1.749], [1.304, 1.752], [1.175, 1.744], [1.12, 1.749]]],
  ['Maple St', 2, [[-6, 2.28], [-4.058, 2.28], [-4.014, 2.265], [-3.941, 2.227], [-3.635, 2.13], [-3.515, 2.078], [-3.041, 1.922], [-2.938, 1.903], [-2.577, 1.785], [-2.52, 1.773], [-2.444, 1.765], [-2.153, 1.756], [-1.873, 1.756], [-1.741, 1.748], [.181, 1.75], [.982, 1.745], [1.12, 1.749]]],
  ['Blondo St', 2, [[-6, 1.243], [-5, 1.244], [-4.86, 1.242], [-4.728, 1.235], [-4.008, 1.237], [-3.712, 1.242], [-3.572, 1.24], [-3.256, 1.248], [-1.718, 1.25], [-1.518, 1.254], [-.939, 1.249], [.001, 1.253], [.181, 1.249], [.94, 1.246], [2.08, 1.25]]],
  ['Hamilton St', 2, [[2.087, .857], [2.161, .863], [2.678, .858], [3.196, .866], [3.433, .851], [3.562, .86], [3.98, .86]]],
  ['Lake St', 2, [[2.07, 1.47], [2.223, 1.495], [2.293, 1.5], [2.989, 1.498], [3.968, 1.507], [4.487, 1.505]]],
  ['Military Ave', 2, [[1.12, 1.749], [1.018, 1.837], [.976, 1.864], [.927, 1.874], [.799, 1.872], [.768, 1.885], [.755, 1.896], [.734, 1.925], [.654, 2.106], [.619, 2.152], [.492, 2.249], [.345, 2.373], [.339, 2.384], [.339, 2.411], [.309, 2.448], [0, 2.67]], { cut: 1 }],
  ['Ames Ave', 2, [[-.002, 2.742], [.013, 2.746], [.129, 2.735], [.267, 2.743], [.623, 2.745], [1.929, 2.74], [2.547, 2.752], [2.986, 2.75], [3.926, 2.756], [4.037, 2.745], [4.216, 2.745], [4.271, 2.733], [4.315, 2.701], [4.48, 2.5]]],
  ['Fort St', 2, [[1, 3.24], [3.98, 3.25]]],
  ['Sorensen Pkwy', 2, [[0, 4], [1.178, 4], [1.237, 3.997], [1.295, 3.986], [1.331, 3.971], [1.38, 3.939], [1.464, 3.854], [1.566, 3.732], [1.608, 3.689], [1.702, 3.615], [1.753, 3.586], [1.808, 3.565], [1.886, 3.546], [1.964, 3.536], [2.062, 3.545], [2.237, 3.581], [2.295, 3.58], [2.373, 3.563], [2.463, 3.522], [2.737, 3.358], [2.997, 3.211], [3.268, 3.042], [3.341, 3.017], [3.5, 3]]],
  ['Storz Expy', 2, [[3.5, 3], [3.798, 3.026], [3.873, 3.047], [4.027, 3.138], [4.073, 3.175], [4.109, 3.22], [4.212, 3.391], [4.261, 3.453], [4.305, 3.492], [4.356, 3.519], [4.452, 3.546], [4.51, 3.554], [4.69, 3.563], [5.029, 3.55], [5.547, 3.54], [5.624, 3.526], [5.714, 3.485], [5.777, 3.439], [5.953, 3.248], [6.15, 3.05]]],
  ['L St', 3, [[-5, -3.26], [-4.061, -3.26], [-3.987, -3.268], [-3.775, -3.306], [-3.696, -3.311], [-3.636, -3.306], [-3.419, -3.271], [-3.255, -3.266], [-2.756, -3.262], [-1.237, -3.267], [-.308, -3.254], [-.037, -3.271], [.141, -3.275], [.34, -3.271], [.497, -3.276], [.62, -3.266], [.797, -3.271], [1.144, -3.264], [1.714, -3.265], [2.11, -3.255], [2.509, -3.256], [2.744, -3.249], [3.089, -3.277], [3.708, -3.276], [3.828, -3.281], [4.205, -3.276], [4.303, -3.254], [4.359, -3.251], [4.476, -3.229], [4.696, -3.234]]],
  ['Q St', 2, [[-6.996, -3.756], [-6.52, -3.76], [-5.807, -3.757], [-5.648, -3.762], [-5.516, -3.776], [-5.399, -3.769], [-4.986, -3.77], [-4.267, -3.76], [-3.068, -3.758], [-2.849, -3.754], [-1.152, -3.756], [-.073, -3.769], [.073, -3.758], [1.052, -3.762], [2.231, -3.753], [2.29, -3.747], [2.382, -3.725], [2.525, -3.75], [2.985, -3.749], [3.724, -3.736], [3.977, -3.743]]],
  ['F St', 2, [[-3, -2.77], [2.48, -2.77]]],
  ['Grover St', 2, [[-1, -2.228], [-.915, -2.26], [-.841, -2.268], [-.642, -2.261], [-.49, -2.228], [-.17, -2.226], [-.131, -2.228], [.004, -2.252], [.064, -2.256], [2.404, -2.259], [2.499, -2.262]]],
  ['168th St', 2, [[-7.98, 1.22], [-7.983, .521], [-8.003, .445], [-8.078, .306], [-8.09, .269], [-8.095, .231], [-8.091, .172], [-8.075, .115], [-8.041, .044], [-7.989, -.035], [-7.977, -.068], [-7.971, -.104], [-7.97, -.204], [-7.976, -.356], [-7.965, -1.515], [-7.971, -1.775]]],
  ['156th St', 2, [[-7, 1.22], [-7, .301], [-6.994, .167], [-6.987, -.465], [-6.978, -.596], [-6.98, -1.695], [-6.982, -1.712], [-7.006, -1.78], [-7.008, -1.809], [-6.978, -1.902], [-6.968, -1.96], [-6.973, -2.358], [-6.967, -2.594], [-6.953, -2.651], [-6.936, -2.687], [-6.915, -2.72], [-6.878, -2.763], [-6.848, -2.817], [-6.841, -2.883], [-6.848, -2.94], [-6.865, -2.997], [-6.888, -3.051], [-6.945, -3.157], [-6.967, -3.231], [-6.97, -3.77]]],
  ['144th St', 3, [[-5.995, 2.279], [-5.991, 1.32], [-5.998, 1.189], [-6.004, .766], [-5.998, .55], [-6, .452], [-5.993, .318], [-6, .136], [-6, -.703], [-5.98, -.84], [-5.979, -3.766]]],
  ['132nd St', 2, [[-5, 2.28], [-5, 1.299], [-4.991, 1.073], [-4.99, .572], [-4.998, .253], [-4.986, -.485], [-4.994, -.815], [-4.992, -.972], [-4.984, -1.104], [-4.983, -1.504], [-4.986, -1.704], [-5, -1.847], [-5, -3.77]]],
  ['120th St', 2, [[-4.003, 2.264], [-3.995, 1.466], [-4, 1.287], [-3.994, 1.067], [-3.994, .727], [-4.004, .348], [-3.997, -.091], [-4.001, -.591], [-3.998, -.771], [-4.002, -.949], [-4.004, -1.569], [-4.001, -1.768], [-4.007, -2.427], [-4.003, -3.287], [-3.993, -3.766]]],
  ['108th St', 2, [[-3, 1.9], [-2.997, -.285], [-2.988, -.344], [-2.965, -.441], [-2.944, -.497], [-2.914, -.548], [-2.81, -.695], [-2.791, -.73], [-2.778, -.766], [-2.769, -.824], [-2.761, -1.325], [-2.756, -1.385], [-2.736, -1.461], [-2.62, -1.76]]],
  ['108th St', 2, [[-2.999, -1.76], [-3.005, -1.899], [-3.008, -2.637], [-3.006, -3.075], [-2.998, -3.334], [-3.005, -3.772]]],
  ['96th St', 1, [[-2, 1.249], [-2, .326], [-1.996, .206], [-2.004, -.754]]],
  ['96th St', 2, [[-2, -1.79], [-2, -3.76]]],
  ['90th St', 3, [[-1.5, 2.15], [-1.5, .327], [-1.504, .169], [-1.5, .029], [-1.507, -1.754]]],
  ['84th St', 2, [[-1, .12], [-1, -3.76]]],
  ['72nd St', 3, [[0, 4], [0, -3.77]]],
  ['67th St', 2, [[.453, -.75], [.44, -.758], [.438, -.776], [.447, -.87], [.471, -1.041], [.471, -1.382], [.495, -1.507], [.482, -1.516]]],
  ['60th St', 2, [[.995, 4.002], [.99, 3.722], [.992, 2.762], [.985, 1.942], [1, 1.798], [1, .057], [1.016, -.142], [1.014, -.361], [.99, -.497], [.985, -.557], [.986, -1.437], [.99, -1.576], [.991, -2.197], [.998, -2.376], [1.002, -2.734], [.998, -3.21], [.988, -3.563], [.99, -3.763]]],
  ['50th St', 2, [[1.748, 1.501], [1.742, 1.489], [1.74, 1.433], [1.742, .958], [1.737, .78], [1.74, -.438], [1.75, -.564], [1.75, -1.184], [1.741, -1.335], [1.739, -2.63], [1.741, -2.709], [1.752, -2.755], [1.761, -2.765], [1.763, -2.775]]],
  ['Saddle Creek Rd', 2, [[1.63, -1.26], [1.654, -1.184], [1.678, -1.13], [1.699, -1.097], [1.764, -1.021], [1.795, -.972], [1.816, -.917], [1.841, -.82], [1.871, -.747], [2.004, -.525], [2.084, -.365], [2.197, -.226], [2.218, -.193], [2.233, -.157], [2.245, -.1], [2.248, -0], [2.229, .319], [2.212, .437], [2.17, .57]], { cut: 1 }],
  ['42nd St', 2, [[2.5, 3.25], [2.5, .632], [2.53, .499], [2.529, .18], [2.524, .144], [2.499, .068], [2.494, .036], [2.491, -.755], [2.496, -.93], [2.49, -1.084], [2.489, -2.187], [2.484, -2.409], [2.488, -2.688], [2.467, -3.186], [2.479, -3.312], [2.46, -3.75]]],
  ['36th St', 2, [[2.985, .57], [2.993, -.211], [2.991, -1.194], [3.022, -1.303], [3.024, -1.381], [3.024, -1.582], [3.019, -1.657], [2.995, -1.734], [2.986, -1.781], [2.993, -2.096]]],
  ['30th St', 2, [[3.501, 3.998], [3.491, 3.684], [3.491, 3.324], [3.495, 3.204], [3.514, 3.092], [3.497, 2.98], [3.491, 2.821], [3.488, .752], [3.496, .533], [3.479, .314], [3.42, 0]]],
  ['24th St', 2, [[3.992, 3.243], [3.986, 1.452], [3.987, .43], [3.99, .31], [3.986, .191], [3.995, -.069], [3.992, -.33], [3.978, -.453], [3.987, -.791], [3.988, -1.151], [3.986, -2.012], [3.979, -2.172], [3.986, -2.486], [3.985, -3.67], [3.982, -3.728], [3.977, -3.743]]],
  ['16th St', 2, [[4.49, 2.507], [4.488, 1.569], [4.48, 1.433], [4.48, -1.7]]],
  ['13th St', 2, [[4.7, .57], [4.703, -.571], [4.699, -1.814], [4.703, -2.153], [4.698, -2.313], [4.696, -3.234]]],
  ['10th St', 2, [[4.911, .458], [4.91, .239], [4.915, .1], [4.91, -.458], [4.902, -.529], [4.909, -.603], [4.899, -1.76]]],
  ['Abbott Dr', 2, [[4.62, .57], [4.759, .587], [4.832, .613], [4.882, .645], [4.926, .684], [5.077, .871], [5.121, .909], [5.154, .928], [5.191, .942], [5.404, .993], [5.455, 1.02], [5.548, 1.095], [5.616, 1.168], [6.023, 1.713], [6.22, 2.014], [6.262, 2.104], [6.36, 2.429], [6.37, 2.507], [6.369, 2.707], [6.353, 2.784], [6.329, 2.838], [6.299, 2.89], [6.263, 2.937], [6.15, 3.05]]],
  ['Happy Hollow Blvd', 1, [[1.017, -.366], [1.073, -.246], [1.103, -.11], [1.117, -.075], [1.14, -.048], [1.196, -.001], [1.219, .05], [1.241, .082], [1.318, .17], [1.338, .204], [1.409, .363], [1.418, .399], [1.423, .517], [1.437, .596], [1.466, .692], [1.524, .819], [1.543, .933], [1.556, .965], [1.579, .987], [1.595, .994], [1.703, 1.009], [1.731, 1.019], [1.75, 1.018]], { cut: 1 }],
  ['Elmwood Park Rd', 1, [[.45, -.75], [.491, -.659], [.526, -.612], [.797, -.371], [.848, -.344], [.885, -.336], [.944, -.342], [1.02, -.365]], { cut: 1 }],
  ['Underwood Ave', 1, [[.23, 0], [.23, .14], [.235, .178], [.254, .232], [.277, .264], [.305, .287], [.339, .303], [.434, .325], [.544, .364], [.603, .37], [1.941, .37], [2.22, .36]], { cut: 1 }],
  ['Western Ave', 1, [[-1.999, .75], [-.283, .749], [-.248, .743], [-.153, .706], [-.094, .704], [-.058, .708], [.027, .745], [.045, .748], [.942, .744], [1.48, .75]], { cut: 1 }],
  ['Turner Blvd', 1, [[3.42, 0], [3.417, -.12], [3.404, -.178], [3.388, -.214], [3.357, -.265], [3.307, -.327], [3.191, -.434], [3.168, -.484], [3.165, -.543], [3.171, -.603], [3.23, -1]], { cut: 1 }],
  ['Woolworth Ave', 1, [[2.49, -1], [3.98, -1]], { cut: 1 }],
  ['Park Ave', 1, [[3.525, -.14], [3.525, -.98], [3.53, -1.42]], { cut: 1 }],
  ['Ed Creighton Ave', 1, [[3.29, -1.25], [3.298, -1.369], [3.312, -1.397], [3.336, -1.413], [3.371, -1.418], [3.692, -1.407], [3.731, -1.41], [3.789, -1.423], [3.902, -1.463], [3.98, -1.48]], { cut: 1 }],
  ['Deer Park Blvd', 1, [[2.99, -2.09], [3.149, -2.089], [3.604, -2.071], [3.862, -2.079], [3.98, -2.09]], { cut: 1 }],
  ['Vinton St', 1, [[3.98, -2.09], [4.139, -2.068], [4.19, -2.048], [4.227, -2.008], [4.28, -1.922], [4.339, -1.842], [4.382, -1.802], [4.45, -1.76], [4.504, -1.734], [4.561, -1.717], [4.62, -1.71], [4.7, -1.71]], { cut: 1 }],
  ['Fontenelle Blvd', 1, [[2.08, 1.49], [2.1, 1.568], [2.11, 1.647], [2.117, 2.188], [2.156, 2.425], [2.17, 2.484], [2.191, 2.54], [2.327, 2.808], [2.348, 2.863], [2.368, 2.961], [2.379, 3.121], [2.393, 3.177], [2.421, 3.228], [2.449, 3.254], [2.481, 3.274], [2.517, 3.288], [2.75, 3.35]], { cut: 1 }],
  ['John Creighton Blvd', 1, [[3.36, 2.745], [3.361, 2.227], [3.376, 1.988], [3.374, 1.929], [3.366, 1.891], [3.349, 1.858], [3.325, 1.831], [3.273, 1.807], [3.197, 1.785], [3.152, 1.755], [3.129, 1.725], [3, 1.5]], { cut: 1 }],
  ['Locust St', 1, [[4.48, 1.75], [6.05, 1.75]], { cut: 1 }],
  ['Regency Pkwy', 1, [[-2.27, .25], [-2.291, .112], [-2.301, .074], [-2.317, .04], [-2.339, .008], [-2.395, -.048], [-2.442, -.083], [-2.511, -.123], [-2.54, -.147], [-2.571, -.193], [-2.601, -.288], [-2.617, -.385], [-2.612, -.504], [-2.6, -.603], [-2.57, -.76]], { cut: 1 }],
  ['114th St', 1, [[-3.504, .247], [-3.499, .108], [-3.502, -1.771]], { cut: 1 }],
  ['78th St', 1, [[-.5, 0], [-.5, -1.77]], { cut: 1 }],
  ['Mercy Rd', 1, [[0, -1.03], [.118, -1.045], [.271, -1.088], [.47, -1.1]], { cut: 1 }],
  ['Industrial Rd', 1, [[-6.97, -1.87], [-6.792, -1.895], [-6.699, -1.927], [-6.469, -2.049], [-6.077, -2.288], [-6.013, -2.336], [-5.955, -2.39], [-5.575, -2.827], [-5.389, -3.036], [-5.332, -3.092], [-5.24, -3.168], [-5.189, -3.198], [-5.134, -3.22], [-5, -3.26]], { cut: 1 }],
  ['Millard Ave', 1, [[-5, -3.26], [-5.257, -3.506], [-5.55, -3.77]], { cut: 1 }],
];

// Interstates pass overhead: scenery, not drivable.
const OVERPASS_DEFS = [
  ['I-680', [[-2.6, 2.4], [-2.7, 1.9], [-2.73, 1.2], [-2.73, .6], [-2.74, -.1], [-2.88, -.42], [-3.15, -.65], [-3.23, -1], [-3.28, -1.7], [-3.36, -2.2], [-3.48, -2.6]]],
  ['I-80', [[-3.85, -4.2], [-3.68, -3.6], [-3.55, -3.1], [-3.5, -2.75], [-3.35, -2.5], [-3.1, -2.47], [-2.5, -2.57], [-1.6, -2.6], [-1.1, -2.5], [0, -2.5], [1, -2.5], [1.6, -2.6], [2.1, -2.57], [2.5, -2.42], [3.1, -2.28], [3.5, -2.19], [3.75, -2.3], [4.2, -2.3], [4.5, -2.17], [4.8, -2.04], [5.6, -1.96]]],
  ['I-480', [[3.62, -2.24], [3.6, -1.9], [3.65, -1.5], [3.645, -.7], [3.63, -.2], [3.68, .12], [3.85, .23], [4.4, .24], [4.7, .2], [4.95, .11], [5.4, .1]]],
  ['US-75', [[3.68, .12], [3.7, .5], [3.69, 1.2], [3.7, 2.4], [3.72, 2.9]]],
  ['US-75', [[3.75, -2.3], [3.78, -2.5], [3.68, -2.75], [3.7, -3], [3.84, -3.35], [3.87, -3.9]]],
];

// ---------- small maths ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapAng = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash2 = (a, b) => (Math.imul(a + 1013, 374761393) ^ Math.imul(b + 7919, 668265263)) >>> 0;
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- hills: Omaha is not flat ----------
const RIVER = [[-4.6, 5], [-3.7, 5], [-3.2, 5.12], [-2.8, 5.35], [-2.3, 5.72], [-1.8, 5.82], [-1.1, 5.68], [-.7, 5.5], [-.3, 5.33], [.35, 5.3], [.7, 5.42], [.95, 5.75], [1.3, 6.6], [1.7, 7], [3.4, 7.1], [4.6, 6.7]]; // west bank: miles north, miles east
const riverX = z => { const y = -z / S; let i = 1; while (i < RIVER.length - 1 && RIVER[i][0] < y) i++; const a = RIVER[i - 1], b = RIVER[i]; return lerp(a[1], b[1], smooth(a[0], b[0], y)) * S; };
function H(x, z) {
  const m = 1 - smooth(3.7 * S, 4.7 * S, x);
  const base = 20 * (1 - smooth(3.0 * S, 5.0 * S, x));
  return base + m * (5.6 * Math.sin(x * .0137 + 1.2 * Math.sin(z * .0045)) * Math.cos(z * .0118 + .6)
    + 2.1 * Math.sin(x * .029 + z * .017) + 1.6 * Math.cos(z * .031 - x * .009))
    + .5 * Math.sin(x * .02) * Math.sin(z * .023);
}

// ---------- roads ----------
class Road {
  constructor(id, [name, lanes, pts, o = {}]) {
    Object.assign(this, { id, name, lanes, o });
    this.hw = lanes === 1 ? 6.2 : lanes * 3.5 + .8;
    this.raw = pts.map(p => [p[0] * S, -p[1] * S]);
    this.build();
  }
  build() {
    const r = this.raw, fine = [];
    if (r.length > 2) {
      const g = i => r[clamp(i, 0, r.length - 1)];
      for (let i = 0; i < r.length - 1; i++) {
        const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
        for (let k = 0; k < n; k++) {
          const t = k / n, t2 = t * t, t3 = t2 * t, L = Math.hypot(c[0] - b[0], c[1] - b[1]);
          const lab = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, lcd = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1e-6, T = (p, q, r, u, v, j) => ((q[j] - p[j]) / u * v + (r[j] - q[j]) / v * u) / (u + v), ta = j => lab > 1e-5 ? T(a, b, c, lab, L, j) : (c[j] - b[j]) / L, tb = j => lcd > 1e-5 ? T(b, c, d, L, lcd, j) : (c[j] - b[j]) / L;
          const f = j => (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * ta(j) * L + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * tb(j) * L;
          fine.push([f(0), f(1)]);
        }
      }
      fine.push(r[r.length - 1]);
    } else fine.push(...r);
    let len = 0; const cum = [0];
    for (let i = 1; i < fine.length; i++) cum.push(len += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const n = Math.max(2, Math.round(len / 7)); this.len = len; this.step = len / n; this.n = n;
    this.px = new Float32Array(n + 1); this.pz = new Float32Array(n + 1);
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = i * this.step; while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const t = clamp((s - cum[j]) / (cum[j + 1] - cum[j]), 0, 1);
      this.px[i] = lerp(fine[j][0], fine[j + 1][0], t); this.pz[i] = lerp(fine[j][1], fine[j + 1][1], t);
    }
  }
  // point at distance s, offset `lat` metres to the right of the +s direction
  at(s, lat = 0, out = {}) {
    s = clamp(s, 0, this.len); const f = s / this.step, i = Math.min(this.n - 1, Math.floor(f)), t = f - i;
    let tx = this.px[i + 1] - this.px[i], tz = this.pz[i + 1] - this.pz[i]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    out.x = this.px[i] + tx * t * l - tz * lat; out.z = this.pz[i] + tz * t * l + tx * lat; out.tx = tx; out.tz = tz; return out;
  }
  laneLat(lane, dir) { return dir * (this.lanes === 1 ? 2 : .25 + 3.5 * (lane + .5)); }
}
const ROADS = ROAD_DEFS.map((d, i) => new Road(i, d));

// ---------- spatial hash of road pieces ----------
const CELL = 48, segHash = new Map();
const cellKey = (i, j) => i * 100003 + j;
function hashRoads() {
  segHash.clear();
  for (const r of ROADS) for (let i = 0; i < r.n; i++) {
    const a = Math.floor((r.px[i] + r.px[i + 1]) / 2 / CELL), b = Math.floor((r.pz[i] + r.pz[i + 1]) / 2 / CELL);
    const k = cellKey(a, b); let l = segHash.get(k); if (!l) segHash.set(k, l = []); l.push(r.id, i);
  }
}
// nearest road surface: d is distance to centre line, edge is distance beyond the kerb
function nearRoad(x, z, skip = -1, reach = 1) {
  const a = Math.floor(x / CELL), b = Math.floor(z / CELL); let best = null, be = 1e9;
  for (let i = a - reach; i <= a + reach; i++) for (let j = b - reach; j <= b + reach; j++) {
    const l = segHash.get(cellKey(i, j)); if (!l) continue;
    for (let q = 0; q < l.length; q += 2) {
      if (l[q] === skip) continue; const r = ROADS[l[q]], n = l[q + 1];
      const ax = r.px[n], az = r.pz[n], dx = r.px[n + 1] - ax, dz = r.pz[n + 1] - az, L = dx * dx + dz * dz;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez), e = d - r.hw;
      if (e < be) { be = e; const l2 = Math.sqrt(L); best = { road: r, s: (n + t) * r.step, d, edge: e, lat: (-dz * ex + dx * ez) / l2, tx: dx / l2, tz: dz / l2 }; }
    }
  }
  return best;
}
hashRoads();
// snap loose ends onto whatever street they meet
for (let pass = 0; pass < 2; pass++) { hashRoads(); for (const r of ROADS) {
  let ch = false;
  for (const e of [0, r.raw.length - 1]) {
    const p = r.raw[e], h = nearRoad(p[0], p[1], r.id, 1);
    if (h && h.d < 45 && h.d > .01) { const q = h.road.at(h.s); r.raw[e] = [q.x, q.z]; ch = true; }
  }
  if (ch) r.build();
} }
hashRoads();

// ---------- junctions ----------
const NODES = [];
function addNode(x, z, a, sa, b, sb) {
  let n = NODES.find(n => Math.hypot(n.x - x, n.z - z) < 24);
  if (!n) { n = { id: NODES.length, x, z, arms: [] }; NODES.push(n); }
  for (const [r, s] of [[a, sa], [b, sb]]) if (r && !n.arms.some(q => q.road === r)) n.arms.push({ road: r, s });
}
for (const a of ROADS) for (let i = 0; i < a.n; i++) {
  const x1 = a.px[i], z1 = a.pz[i], x2 = a.px[i + 1], z2 = a.pz[i + 1], ci = Math.floor(x1 / CELL), cj = Math.floor(z1 / CELL);
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
    const l = segHash.get(cellKey(ci + u, cj + v)); if (!l) continue;
    for (let q = 0; q < l.length; q += 2) {
      if (l[q] <= a.id) continue; const b = ROADS[l[q]], k = l[q + 1];
      const x3 = b.px[k], z3 = b.pz[k], x4 = b.px[k + 1], z4 = b.pz[k + 1], D = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3);
      if (Math.abs(D) < 1) continue;
      const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / D, w = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / D;
      if (t > -.05 && t < 1.05 && w > -.05 && w < 1.05) addNode(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, a, (i + t) * a.step, b, (k + w) * b.step);
    }
  }
}
// dead ends become junctions of one road; ends meeting ends are joined too
for (const r of ROADS) for (const s of [0, r.len]) {
  const p = r.at(s); let n = NODES.find(n => Math.hypot(n.x - p.x, n.z - p.z) < 24);
  if (!n) { n = { id: NODES.length, x: p.x, z: p.z, arms: [] }; NODES.push(n); }
  if (!n.arms.some(q => q.road === r)) n.arms.push({ road: r, s });
}
const EDGES = [];
for (const r of ROADS) {
  r.stops = NODES.flatMap(n => n.arms.filter(a => a.road === r).map(a => ({ s: a.s, node: n }))).sort((a, b) => a.s - b.s);
  for (let i = 0; i < r.stops.length - 1; i++) {
    const a = r.stops[i], b = r.stops[i + 1];
    EDGES.push({ id: EDGES.length, road: r, s0: a.s, s1: b.s, a: a.node, b: b.node, len: b.s - a.s });
  }
}
for (const n of NODES) {
  n.edges = EDGES.filter(e => e.a === n || e.b === n);
  n.real = n.edges.length > 2;                                     // has signals
  n.r = Math.max(...n.arms.map(a => a.road.hw)) + 1;
  for (const a of n.arms) { const p = a.road.at(a.s); a.ew = Math.abs(p.tx) > Math.abs(p.tz); a.other = Math.max(0, ...n.arms.filter(q => q !== a).map(q => q.road.hw)); }
}
const edgeAt = (road, s) => EDGES.find(e => e.road === road && s >= e.s0 - .01 && s <= e.s1 + .01);

// ---------- signals: 0 green, 1 yellow, 2 red ----------
function signal(node, ew, t) {
  const c = (t + node.id * 5.3) % 20, p = ew ? c : (c + 10) % 20;
  return p < 7.6 ? 0 : p < 9.2 ? 1 : 2;
}

// ---------- the way the GPS sends you: big streets only, unless you are already on a cut-through ----------
let SCOUT = false; // true: count the cut-throughs too
function findPath(from, to, closed = new Set()) {
  // from/to: {road,s}; from.dir = +1/-1 prefers carrying on ahead
  const dist = new Map(), prev = new Map(), done = new Set(), q = [];
  const relax = (n, d, via) => { if (d < (dist.get(n) ?? 1e9)) { dist.set(n, d); prev.set(n, via); q.push(n); } };
  const e0 = edgeAt(from.road, from.s), e1 = edgeAt(to.road, to.s); if (!e0 || !e1) return null;
  let direct = 1e9;
  if (e0 === e1) direct = Math.abs(from.s - to.s) + (Math.sign(to.s - from.s) === from.dir || !from.dir || Math.abs(from.s - to.s) < 16 ? 0 : 1e5); // going back the way you came is a last resort (dead ends only)
  relax(e0.b, e0.s1 - from.s + (from.dir === -1 ? 1e5 : 0), { edge: e0, first: true, dir: 1 });
  relax(e0.a, from.s - e0.s0 + (from.dir === 1 ? 1e5 : 0), { edge: e0, first: true, dir: -1 });
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (dist.get(q[i]) < dist.get(q[bi])) bi = i;
    const n = q.splice(bi, 1)[0]; if (done.has(n)) continue; done.add(n);
    const pr = prev.get(n);
    for (const e of n.edges) {
      if (closed.has(e.id) || (e === pr.edge && n.edges.length > 1)) continue;
      const m = e.a === n ? e.b : e.a, turn = e.road === pr.edge.road ? 0 : 35;
      relax(m, dist.get(n) + e.len * (e.road.o.cut && !SCOUT && e.road !== from.road ? 30 : 1) + turn, { edge: e, node: n, dir: e.a === n ? 1 : -1 });
    }
  }
  const da = (dist.get(e1.a) ?? 1e9) + to.s - e1.s0, db = (dist.get(e1.b) ?? 1e9) + e1.s1 - to.s;
  if (direct <= da && direct <= db) { const L = [{ road: from.road, s0: from.s, s1: to.s, edge: e0 }]; return finish(L); }
  let n = da < db ? e1.a : e1.b; if (Math.min(da, db) > 1e8) return null;
  const legs = [{ road: to.road, s0: da < db ? e1.s0 : e1.s1, s1: to.s, edge: e1 }];
  while (n) {
    const p = prev.get(n), e = p.edge;
    if (p.first) { legs.unshift({ road: e.road, s0: from.s, s1: p.dir > 0 ? e.s1 : e.s0, edge: e }); break; }
    legs.unshift({ road: e.road, s0: p.dir > 0 ? e.s0 : e.s1, s1: p.dir > 0 ? e.s1 : e.s0, edge: e }); n = p.node;
  }
  return finish(legs);
  function finish(l) { const out = { legs: l, len: 0, turns: [] };
    l.forEach((g, i) => { g.dir = Math.sign(g.s1 - g.s0) || 1; g.at = out.len; out.len += Math.abs(g.s1 - g.s0);
      if (i) { const a = l[i - 1], p = a.road.at(a.s1), pa = a.road.at(a.s1 - a.dir * 12), nb = g.road.at(g.s0 + g.dir * 12);
        const h1 = Math.atan2(p.x - pa.x, -(p.z - pa.z)), h2 = Math.atan2(nb.x - p.x, -(nb.z - p.z)), d = wrapAng(h2 - h1);
        if (a.road !== g.road || Math.abs(d) > .9) out.turns.push({ at: g.at, name: g.road.name, ang: d, x: p.x, z: p.z }); } });
    return out; }
}

// ---------- places and trips ----------
const PLACES = {
  crossroads: { n: '72nd & Dodge', x: .05, y: 0 }, aksarben: { n: 'Aksarben Village', x: .47, y: -.93 },
  oldmarket: { n: 'the Old Market', x: 4.8, y: -.285 }, dundee: { n: 'Dundee', x: 1.75, y: .27 },
  benson: { n: 'Benson', x: .9, y: 1.75 }, blackstone: { n: 'Blackstone', x: 2.75, y: -.13 },
  uno: { n: 'UNO', x: .72, y: 0 }, ballpark: { n: 'the ballpark', x: 4.75, y: .59 },
  zoo: { n: 'the Zoo', x: 4.7, y: -2.42 }, southo: { n: 'South O', x: 3.98, y: -3.55 },
  medcenter: { n: 'the Med Center', x: 2.5, y: -.32 }, westroads: { n: 'Westroads', x: -2.36, y: .25 },
  boystown: { n: 'Boys Town', x: -5.65, y: .24 }, oakview: { n: 'Oakview', x: -5.75, y: -1.77 },
  eppley: { n: 'Eppley Airfield', x: 6.37, y: 2.62 }, station: { n: 'the Durham', x: 4.91, y: -.66 },
  lst: { n: '84th & L', x: -.92, y: -3.27 }, village: { n: '168th & Dodge', x: -7.95, y: .24 },
  north: { n: '30th & Ames', x: 3.5, y: 2.68 }, memorial: { n: 'Memorial Park', x: 1.12, y: 0 },
  creighton: { n: 'Creighton', x: 3.98, y: .42 }, hanscom: { n: 'Hanscom Park', x: 3.2, y: -1.25 },
  miller: { n: 'Miller Park', x: 3.5, y: 3.8 }, field: { n: 'Field Club', x: 2.99, y: -1.45 },
  rockbrook: { n: 'Rockbrook', x: -2.72, y: -1.66 }, millard: { n: 'Millard', x: -5, y: -3.5 },
  maple90: { n: '90th & Maple', x: -1.5, y: 1.62 }, maple120: { n: '120th & Maple', x: -4, y: 2.1 },
  center132: { n: '132nd & Center', x: -5, y: -1.6 }, lake24: { n: '24th & Lake', x: 3.98, y: 1.38 },
  little: { n: 'Little Italy', x: 4.91, y: -1.15 },
};
for (const k in PLACES) { const p = PLACES[k]; p.id = k; const h = nearRoad(p.x * S, -p.y * S); p.road = h.road; p.s = h.s; const q = h.road.at(h.s); p.wx = q.x; p.wz = q.z; }

const TRIPS = [
  { id: 'lunch', t: 'Lunch in Aksarben', d: 'You have a half hour. You spent most of it finding your keys.', a: 'crossroads', b: 'aksarben', sky: 'day', diff: 1, zones: 1, shut: 0 },
  { id: 'reuben', t: 'The Reuben run', d: 'Blackstone, birthplace of the Reuben. Farnam is torn up for the streetcar. Obviously.', a: 'benson', b: 'blackstone', sky: 'gold', diff: 2, zones: 2, shut: 0 },
  { id: 'dodge', t: 'Straight down Dodge', d: 'Five miles, one road. How hard could it be?', a: 'crossroads', b: 'oldmarket', sky: 'day', diff: 2, zones: 3, shut: 1 },
  { id: 'pitch', t: 'First pitch', d: 'Game starts when it starts, with or without you.', a: 'uno', b: 'ballpark', sky: 'gold', diff: 3, zones: 3, shut: 1 },
  { id: 'zoo', t: 'Zoo with the kids', d: 'They have to pee. They are not kidding.', a: 'dundee', b: 'zoo', sky: 'rain', diff: 3, zones: 3, shut: 1 },
  { id: 'shift', t: 'Late for shift', d: 'South O to the Med Center before the charge nurse notices.', a: 'southo', b: 'medcenter', sky: 'night', diff: 3, zones: 3, shut: 1 },
  { id: 'freeze', t: 'Freeze, thaw, repeat', d: 'It snowed. It melted. It snowed. The road gave up.', a: 'westroads', b: 'benson', sky: 'snow', diff: 4, zones: 2, shut: 1 },
  { id: 'commute', t: 'The commute', d: 'Boys Town to the Durham in the rain. Pack a spare. Pack two.', a: 'boystown', b: 'station', sky: 'rain', diff: 4, zones: 6, shut: 2 },
  { id: 'flight', t: 'Flight leaves at six', d: 'Oakview to Eppley at night. Clear across town, through every cone the city owns.', a: 'oakview', b: 'eppley', sky: 'night', diff: 5, zones: 8, shut: 2 },
];
