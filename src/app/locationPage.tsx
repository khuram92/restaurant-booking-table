// import {
//   getEveryRestaurant,
//   resolveImageUrl,
//   type Restaurant,
// } from "@/api/restaurantApi";
// import NavigationBar from "@/components/navigationBar";
// import RouteLine from "@/components/RouteLine";
// import RoutePanel from "@/components/RoutePanel";
// import { getClosedReason, isRestaurantOpen } from "@/utils/closedDays";
// import { distanceKm, withDistance } from "@/utils/distance";
// import type { Coordinates } from "@/utils/location";
// import { useDirections } from "@/utils/useDirections";
// import { useMyLocation } from "@/utils/useMyLocation";
// import { Ionicons } from "@expo/vector-icons";
// import {
//   Camera,
//   Map,
//   Marker,
//   UserLocation,
//   type CameraRef,
//   type InitialViewState,
// } from "@maplibre/maplibre-react-native";
// import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
// import { useCallback, useEffect, useRef, useState } from "react";
// import {
//   ActivityIndicator,
//   BackHandler,
//   FlatList,
//   Image,
//   Keyboard,
//   Pressable,
//   Text,
//   useWindowDimensions,
//   View,
// } from "react-native";
// import { Searchbar } from "react-native-paper";

// const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
// const CLOSE_ZOOM = 14;
// const CARD_GAP = 12;
// // Keeps pins clear of the buttons at the top and the cards at the bottom
// const MAP_PADDING = { top: 70, right: 40, bottom: 230, left: 40 };
// const ROUTE_PADDING = { top: 60, right: 70, bottom: 50, left: 50 };

// type Place = Restaurant & {
//   latitude: number;
//   longitude: number;
//   distance?: string;
// };

// const hasLocation = (r: Restaurant): r is Place =>
//   typeof r.latitude === "number" && typeof r.longitude === "number";

// /** A view that fits all the places, or Pakistan if there are none. */
// const getViewOf = (places: Place[]): InitialViewState => {
//   if (places.length === 0) return { center: [69.35, 30.38], zoom: 4.5 };

//   const lngs = places.map((p) => p.longitude);
//   const lats = places.map((p) => p.latitude);
//   const west = Math.min(...lngs);
//   const east = Math.max(...lngs);
//   const south = Math.min(...lats);
//   const north = Math.max(...lats);

//   // All in one small area: a box this tiny would zoom in too far
//   if (east - west < 0.02 && north - south < 0.02) {
//     return {
//       center: [(west + east) / 2, (south + north) / 2],
//       zoom: CLOSE_ZOOM,
//       padding: MAP_PADDING,
//     };
//   }
//   return { bounds: [west, south, east, north], padding: MAP_PADDING };
// };

// /** A box around the whole route: [west, south, east, north] */
// const getBounds = (
//   line: [number, number][],
// ): [number, number, number, number] =>
//   line.reduce<[number, number, number, number]>(
//     ([west, south, east, north], [lng, lat]) => [
//       Math.min(west, lng),
//       Math.min(south, lat),
//       Math.max(east, lng),
//       Math.max(north, lat),
//     ],
//     [180, 90, -180, -90],
//   );

// const sortByDistance = (places: Place[], me: Coordinates | null) =>
//   me
//     ? [...places].sort((a, b) => distanceKm(me, a) - distanceKm(me, b))
//     : places;

// const Chip = ({
//   label,
//   selected,
//   onPress,
// }: {
//   label: string;
//   selected: boolean;
//   onPress: () => void;
// }) => (
//   <Pressable
//     onPress={onPress}
//     hitSlop={6}
//     accessibilityRole="button"
//     accessibilityState={{ selected }}
//     className={`rounded-full border px-4 py-2 ${
//       selected ? "border-[#143d7b] bg-[#143d7b]" : "border-gray-300 bg-white"
//     }`}>
//     <Text className={selected ? "font-semibold text-white" : "text-black"}>
//       {label}
//     </Text>
//   </Pressable>
// );

// /** The label on the map: the rating, or the name when it's selected. */
// const Pin = ({ place, active }: { place: Place; active: boolean }) => (
//   <View accessible accessibilityLabel={place.name} className="items-center">
//     <View
//       className={`flex-row items-center rounded-full border-2 border-white px-3 py-1.5 ${
//         active ? "bg-red-600" : "bg-[#143d7b]"
//       }`}
//       style={{ elevation: 4 }}>
//       <Ionicons name="restaurant" size={active ? 16 : 13} color="white" />
//       <Text
//         numberOfLines={1}
//         className={`ml-1 max-w-[160px] font-bold text-white ${
//           active ? "text-sm" : "text-xs"
//         }`}>
//         {active
//           ? place.name
//           : place.reviewCount
//             ? place.rating.toFixed(1)
//             : "New"}
//       </Text>
//     </View>
//     <Ionicons
//       name="caret-down"
//       size={16}
//       color={active ? "#dc2626" : "#143d7b"}
//       style={{ marginTop: -6 }}
//     />
//   </View>
// );

// const PlaceCard = ({
//   place,
//   width,
//   onDirections,
// }: {
//   place: Place;
//   width: number;
//   onDirections: () => void;
// }) => {
//   const image = resolveImageUrl(place.images?.[0]);
//   const open = isRestaurantOpen(place);

//   return (
//     <Pressable
//       onPress={() =>
//         router.push({ pathname: "/bookAtable", params: { id: place._id } })
//       }
//       accessibilityRole="button"
//       accessibilityLabel={`Open ${place.name}`}
//       className="rounded-2xl bg-white p-3"
//       style={{ width, elevation: 5 }}>
//       <View className="flex-row">
//         {image ? (
//           <Image source={{ uri: image }} className="h-20 w-20 rounded-xl" />
//         ) : (
//           <View className="h-20 w-20 items-center justify-center rounded-xl bg-blue-50">
//             <Ionicons name="restaurant" size={28} color="#143d7b" />
//           </View>
//         )}

//         <View className="ml-3 flex-1">
//           <Text numberOfLines={1} className="text-lg font-bold text-black">
//             {place.name}
//           </Text>
//           <Text numberOfLines={1} className="text-sm text-gray-700">
//             {place.cuisines || "Various"}
//           </Text>
//           <View className="mt-1 flex-row items-center">
//             <Ionicons name="star" size={14} color="#143d7b" />
//             <Text className="ml-1 text-sm text-black">
//               {(place.rating || 0).toFixed(1)} ({place.reviewCount || 0})
//             </Text>
//             {place.distance && (
//               <>
//                 <Ionicons
//                   name="navigate"
//                   size={13}
//                   color="#143d7b"
//                   style={{ marginLeft: 12 }}
//                 />
//                 <Text className="ml-1 text-sm text-black">
//                   {place.distance}
//                 </Text>
//               </>
//             )}
//           </View>
//           {open !== null && (
//             <Text
//               className={`mt-0.5 text-sm font-semibold ${
//                 open ? "text-green-700" : "text-red-700"
//               }`}>
//               {open
//                 ? `Open until ${place.closingTime}`
//                 : getClosedReason(new Date(), place)
//                   ? "Closed today"
//                   : `Closed, opens ${place.openingTime}`}
//             </Text>
//           )}
//         </View>
//       </View>

//       <View className="mt-3 flex-row gap-3">
//         <Pressable
//           onPress={onDirections}
//           accessibilityRole="button"
//           className="flex-1 flex-row items-center justify-center rounded-full border border-[#143d7b] py-2.5">
//           <Ionicons name="navigate-outline" size={16} color="#143d7b" />
//           <Text className="ml-1 font-semibold text-[#143d7b]">Directions</Text>
//         </Pressable>
//         <Pressable
//           onPress={() =>
//             router.push({
//               pathname: "/tableRequirements",
//               params: { restaurantId: place._id },
//             })
//           }
//           accessibilityRole="button"
//           className="flex-1 items-center justify-center rounded-full bg-[#143d7b] py-2.5">
//           <Text className="font-semibold text-white">Book a table</Text>
//         </Pressable>
//       </View>
//     </Pressable>
//   );
// };

// const MapButton = ({
//   icon,
//   label,
//   loading,
//   onPress,
// }: {
//   icon: "locate" | "scan-outline";
//   label: string;
//   loading?: boolean;
//   onPress: () => void;
// }) => (
//   <Pressable
//     onPress={onPress}
//     disabled={loading}
//     accessibilityRole="button"
//     accessibilityLabel={label}
//     className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-white"
//     style={{ elevation: 5 }}>
//     {loading ? (
//       <ActivityIndicator color="#143d7b" />
//     ) : (
//       <Ionicons name={icon} size={24} color="#143d7b" />
//     )}
//   </Pressable>
// );

// export default function LocationPage() {
//   // The restaurant page opens this screen with ?directionsTo=<restaurant id>
//   const { directionsTo } = useLocalSearchParams<{ directionsTo?: string }>();
//   const cameraRef = useRef<CameraRef>(null);
//   const cardsRef = useRef<FlatList<Place>>(null);
//   const { width: screenWidth } = useWindowDimensions();
//   const cardWidth = screenWidth - 56; // leaves the next card peeking in
//   const step = cardWidth + CARD_GAP;

//   const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null); // null = not loaded
//   const [failed, setFailed] = useState(false);
//   const [mapFailed, setMapFailed] = useState(false);
//   const [selectedId, setSelectedId] = useState<string | null>(null);
//   const [search, setSearch] = useState("");
//   const [openOnly, setOpenOnly] = useState(false);
//   const [topRated, setTopRated] = useState(false);
//   const [goingToId, setGoingToId] = useState<string | null>(
//     directionsTo ?? null,
//   ); // null = no directions
//   const { myLocation, locating, findMe } = useMyLocation();

//   const load = useCallback(async () => {
//     try {
//       setFailed(false);
//       setRestaurants(await getEveryRestaurant());
//     } catch {
//       setFailed(true);
//     }
//   }, []);

//   useFocusEffect(
//     useCallback(() => {
//       void load();
//     }, [load]),
//   );

//   const located = (restaurants ?? []).filter(hasLocation);
//   const goingTo = located.find((p) => p._id === goingToId);
//   const directions = useDirections(goingTo?._id ?? null, myLocation);
//   const { route } = directions;
//   const query = search.trim().toLowerCase();
//   const places = sortByDistance(
//     withDistance(
//       located.filter(
//         (r) =>
//           `${r.name} ${r.cuisines ?? ""} ${r.city ?? ""}`
//             .toLowerCase()
//             .includes(query) &&
//           (!openOnly || isRestaurantOpen(r) === true) &&
//           (!topRated || (r.rating || 0) >= 4),
//       ),
//       myLocation,
//       false,
//     ),
//     myLocation,
//   );

//   // The highlighted restaurant: the one picked, or the first card
//   const pickedIndex = places.findIndex((p) => p._id === selectedId);
//   const activeIndex = Math.max(0, pickedIndex);
//   const activeId = places[activeIndex]?._id;

//   const flyTo = (place: Coordinates) =>
//     cameraRef.current?.flyTo({
//       center: [place.longitude, place.latitude],
//       zoom: CLOSE_ZOOM,
//       padding: MAP_PADDING,
//       duration: 800,
//     });

//   // Tapping a pin brings up its card
//   const pickPin = (index: number) => {
//     Keyboard.dismiss();
//     setSelectedId(places[index]._id);
//     cardsRef.current?.scrollToIndex({ index, animated: true });
//     flyTo(places[index]);
//   };

//   // Swiping to a card moves the map to its pin
//   const onCardsSettled = (offset: number) => {
//     const index = Math.round(offset / step);
//     const place = places[Math.min(places.length - 1, Math.max(0, index))];
//     if (!place || place._id === activeId) return;
//     setSelectedId(place._id);
//     flyTo(place);
//   };

//   const showAll = () => {
//     Keyboard.dismiss();
//     const view = getViewOf(places);
//     if ("bounds" in view && view.bounds) {
//       cameraRef.current?.fitBounds(view.bounds, {
//         padding: MAP_PADDING,
//         duration: 800,
//       });
//     } else if ("center" in view && view.center) {
//       cameraRef.current?.flyTo({ ...view, center: view.center, duration: 800 });
//     }
//   };

//   // Move to the customer once, as soon as we know where they are
//   const movedToMe = useRef(false);
//   useEffect(() => {
//     if (!myLocation || movedToMe.current) return;
//     movedToMe.current = true;
//     cameraRef.current?.flyTo({
//       center: [myLocation.longitude, myLocation.latitude],
//       zoom: CLOSE_ZOOM - 1,
//       padding: MAP_PADDING,
//       duration: 1000,
//     });
//   }, [myLocation]);

//   const showRoute = useCallback(() => {
//     if (!route) return;
//     cameraRef.current?.fitBounds(getBounds(route.line), {
//       padding: ROUTE_PADDING,
//       duration: 800,
//     });
//   }, [route]);

//   // Show the whole route as soon as it arrives
//   useEffect(() => {
//     showRoute();
//   }, [showRoute]);

//   const startDirections = async (place: Place) => {
//     if (!(await findMe())) return; // no starting point
//     setSelectedId(place._id);
//     setGoingToId(place._id);
//   };

//   const closeDirections = useCallback(() => {
//     if (directionsTo && router.canGoBack()) router.back();
//     else setGoingToId(null);
//   }, [directionsTo]);

//   // Android's back button closes the directions first
//   useEffect(() => {
//     if (!goingToId) return;
//     const listener = BackHandler.addEventListener("hardwareBackPress", () => {
//       closeDirections();
//       return true;
//     });
//     return () => listener.remove();
//   }, [goingToId, closeDirections]);

//   // Opened from a restaurant page: directions need a starting point
//   useEffect(() => {
//     if (directionsTo) void findMe();
//   }, []);

//   const goToMe = () => {
//     if (myLocation) flyTo(myLocation);
//     else void findMe(); // the effect above then moves the map
//   };

//   const clearFilters = () => {
//     setSearch("");
//     setOpenOnly(false);
//     setTopRated(false);
//   };

//   return (
//     <View className="flex-1 bg-white">
//       {goingToId ? (
//         <View className="flex-row items-center px-4 pb-3 pt-14">
//           <Pressable
//             onPress={closeDirections}
//             accessibilityRole="button"
//             accessibilityLabel="Close directions"
//             className="h-11 w-11 justify-center">
//             <Ionicons name="close" size={26} color="#143d7b" />
//           </Pressable>
//           <View className="flex-1">
//             <Text className="text-sm text-gray-700">Directions to</Text>
//             <Text
//               numberOfLines={1}
//               className="text-xl font-bold text-[#143d7b]">
//               {goingTo?.name ?? "..."}
//             </Text>
//           </View>
//         </View>
//       ) : (
//         <View className="px-4 pb-3 pt-14">
//           <Searchbar
//             value={search}
//             onChangeText={setSearch}
//             onSubmitEditing={showAll}
//             placeholder="Restaurant, cuisine or city"
//             elevation={0}
//             style={{
//               backgroundColor: "#f3f4f6",
//               borderRadius: 28,
//             }}
//           />
//           <View className="mt-3 flex-row items-center gap-2">
//             <Chip
//               label="Open now"
//               selected={openOnly}
//               onPress={() => setOpenOnly((on) => !on)}
//             />
//             <Chip
//               label="4+ stars"
//               selected={topRated}
//               onPress={() => setTopRated((on) => !on)}
//             />
//             <Text className="flex-1 text-right text-sm text-gray-700">
//               {restaurants
//                 ? `${places.length} ${places.length === 1 ? "place" : "places"}`
//                 : ""}
//             </Text>
//           </View>
//         </View>
//       )}

//       <View className="flex-1">
//         {restaurants ? (
//           <>
//             <Map
//               style={{ flex: 1 }}
//               mapStyle={MAP_STYLE}
//               attribution
//               attributionPosition={{ top: 8, left: 8 }}
//               logo={false}
//               touchPitch={false}
//               onPress={() => Keyboard.dismiss()}
//               onDidFinishLoadingMap={() => setMapFailed(false)}
//               onDidFailLoadingMap={() => setMapFailed(true)}>
//               <Camera
//                 ref={cameraRef}
//                 initialViewState={
//                   myLocation
//                     ? {
//                         center: [myLocation.longitude, myLocation.latitude],
//                         zoom: CLOSE_ZOOM - 1,
//                         padding: MAP_PADDING,
//                       }
//                     : getViewOf(places)
//                 }
//               />

//               {route && <RouteLine line={route.line} />}

//               {goingTo && (
//                 <Marker
//                   id="destination"
//                   lngLat={[goingTo.longitude, goingTo.latitude]}
//                   anchor="bottom">
//                   <Pin place={goingTo} active />
//                 </Marker>
//               )}

//               {!goingToId &&
//                 places.map((place, index) => (
//                   <Marker
//                     key={place._id}
//                     id={place._id}
//                     lngLat={[place.longitude, place.latitude]}
//                     anchor="bottom"
//                     style={{ zIndex: place._id === activeId ? 1 : 0 }}
//                     onPress={() => pickPin(index)}>
//                     <Pin place={place} active={place._id === activeId} />
//                   </Marker>
//                 ))}

//               {/* On the way, a dot that moves with the customer */}
//               {goingToId && myLocation && <UserLocation />}
//               {!goingToId && myLocation && (
//                 <Marker
//                   id="me"
//                   lngLat={[myLocation.longitude, myLocation.latitude]}>
//                   <View
//                     accessible
//                     accessibilityLabel="You are here"
//                     className="h-5 w-5 rounded-full border-2 border-white bg-blue-500"
//                   />
//                 </Marker>
//               )}
//             </Map>

//             {mapFailed && (
//               <View className="absolute left-4 right-20 top-4 rounded-xl bg-red-50 p-3">
//                 <Text className="text-center text-red-800">
//                   The map could not load. Check your internet connection.
//                 </Text>
//               </View>
//             )}

//             <View className="absolute right-4 top-4">
//               <MapButton
//                 icon="locate"
//                 label="Show my location"
//                 loading={locating}
//                 onPress={goToMe}
//               />
//               {route ? (
//                 <MapButton
//                   icon="scan-outline"
//                   label="Show the whole route"
//                   onPress={showRoute}
//                 />
//               ) : (
//                 !goingToId &&
//                 places.length > 1 && (
//                   <MapButton
//                     icon="scan-outline"
//                     label="Show all restaurants"
//                     onPress={showAll}
//                   />
//                 )
//               )}
//             </View>

//             {!goingToId && (
//               <View className="absolute bottom-3 left-0 right-0">
//                 {places.length > 0 ? (
//                   <FlatList
//                     ref={cardsRef}
//                     // A new list starts at the highlighted card
//                     key={`${cardWidth}-${places.map((p) => p._id).join()}`}
//                     initialScrollIndex={activeIndex}
//                     data={places}
//                     horizontal
//                     keyExtractor={(place) => place._id}
//                     renderItem={({ item }) => (
//                       <PlaceCard
//                         place={item}
//                         width={cardWidth}
//                         onDirections={() => void startDirections(item)}
//                       />
//                     )}
//                     getItemLayout={(_data, index) => ({
//                       length: step,
//                       offset: step * index,
//                       index,
//                     })}
//                     snapToInterval={step}
//                     decelerationRate="fast"
//                     disableIntervalMomentum
//                     showsHorizontalScrollIndicator={false}
//                     keyboardShouldPersistTaps="handled"
//                     contentContainerStyle={{
//                       gap: CARD_GAP,
//                       paddingHorizontal: 28,
//                       paddingVertical: 8,
//                     }}
//                     onMomentumScrollEnd={(event) =>
//                       onCardsSettled(event.nativeEvent.contentOffset.x)
//                     }
//                   />
//                 ) : (
//                   <View
//                     className="mx-4 items-center rounded-2xl bg-white p-5"
//                     style={{ elevation: 5 }}>
//                     <Text className="text-center text-base text-black">
//                       {located.length === 0
//                         ? "No restaurants have added their location yet."
//                         : "No restaurants match your search."}
//                     </Text>
//                     {located.length > 0 && (
//                       <Pressable
//                         onPress={clearFilters}
//                         accessibilityRole="button"
//                         className="mt-3 rounded-full bg-[#143d7b] px-6 py-3">
//                         <Text className="font-semibold text-white">
//                           Clear search and filters
//                         </Text>
//                       </Pressable>
//                     )}
//                   </View>
//                 )}
//               </View>
//             )}
//           </>
//         ) : failed ? (
//           <View className="flex-1 items-center justify-center px-6">
//             <Ionicons name="cloud-offline-outline" size={48} color="#9ca3af" />
//             <Text className="mt-3 text-center text-base text-gray-700">
//               Could not load restaurants.
//             </Text>
//             <Pressable
//               onPress={() => void load()}
//               accessibilityRole="button"
//               className="mt-4 rounded-full bg-[#143d7b] px-6 py-3">
//               <Text className="font-semibold text-white">Retry</Text>
//             </Pressable>
//           </View>
//         ) : (
//           <View className="flex-1 items-center justify-center">
//             <ActivityIndicator size="large" color="#143d7b" />
//           </View>
//         )}
//       </View>

//       {!goingToId ? (
//         <NavigationBar />
//       ) : goingTo && myLocation ? (
//         <RoutePanel
//           to={goingTo}
//           mode={directions.mode}
//           route={route}
//           error={directions.error}
//           onChangeMode={directions.setMode}
//           onRetry={directions.retry}
//           onPickStep={(step) =>
//             cameraRef.current?.flyTo({
//               center: step.at,
//               zoom: 16,
//               duration: 800,
//             })
//           }
//         />
//       ) : (
//         restaurants && (
//           <View className="border-t border-gray-200 px-4 pb-8 pt-4">
//             <Text className="text-center text-base text-gray-700">
//               {goingTo
//                 ? "We need your location to show the way."
//                 : "This restaurant isn't on the map."}
//             </Text>
//             {goingTo && (
//               <Pressable
//                 onPress={() => void findMe()}
//                 disabled={locating}
//                 accessibilityRole="button"
//                 className="mt-3 items-center rounded-full bg-[#143d7b] py-3">
//                 <Text className="font-semibold text-white">
//                   {locating ? "Finding you..." : "Use my location"}
//                 </Text>
//               </Pressable>
//             )}
//           </View>
//         )
//       )}
//     </View>
//   );
// }