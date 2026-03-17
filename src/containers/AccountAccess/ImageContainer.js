import React from 'react'
import s from './ImageContainer.module.scss'
import { scrollImg } from './AccountAccessSlice'
import ImageScroller from '../../components/ImageScroller/ImageScroller'

import { useSelector, useDispatch } from 'react-redux'

// fake data
const imgName = [
    'car_card_01_413x412.png',
    'car_card_02_413x412.png',
    'car_card_03_413x412.png',
    'car_card_04_413x412.png'
];

const imgUrl = imgName.map((name) => require(`../../images/${name}`));
//

export default function ImageContainer() {
  const dispatch = useDispatch();
  const { first } = useSelector((state) => state.accountAccess);

  return (
    <div className={s['img-container']}>
      <ImageScroller
        imgUrl={imgUrl}
        first={first}
        handleLeft={() => {
          const scrollTo = (first - 1 + imgUrl.length) % imgUrl.length;
          dispatch(scrollImg({
            first: scrollTo
          }));
          return scrollTo;
        }}
        handleRight={() => {
          const scrollTo = (first + 1) % imgUrl.length;
          dispatch(scrollImg({
            first: scrollTo
          }));
          return scrollTo;
        }}
      />
    </div>
  )
}
