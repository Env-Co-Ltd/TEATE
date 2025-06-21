import AsyncStorage from 'react-native';

export default class ReactNativeStorage {

  fetch = (key:string) => {
    try {
      const value = AsyncStorage.getItem(`@IngressoCinemas:${key}`);
      if (value !== null) {
        // We have data!!
        return value;
      }
    } catch (error) {
      // TODO: Error retrieving data
      return null;
    }
  }

  save = (key: string, content: any) => {
    try {
      return AsyncStorage.setItem(`@IngressoCinemas:${key}`, content);
    } catch (error) {
      // TODO: Error saving data
      return null;
    }
  }

}
